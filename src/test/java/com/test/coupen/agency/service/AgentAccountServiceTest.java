package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AgentApplication;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentGroupRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.model.AgentStatus;
import com.test.coupen.agency.service.AgentAccountService.Decision;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.LoginSessionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgentAccountServiceTest {

    private static final String EMAIL = "agent@example.com";
    private static final AgentApplication FORM =
            new AgentApplication(" Shree Travels ", "Meena Shah", "98765 43210", "Surat", "", "ABCDE1234F");

    @Mock private AgentRepository agentRepository;
    @Mock private AgentGroupRepository groupRepository;
    @Mock private UserRepository userRepository;
    @Mock private LoginSessionService loginSessionService;
    @Mock private AdminAccessService adminAccessService;
    @Mock private AgentMailService mailService;
    @Mock private PlatformTransactionManager transactionManager;

    @InjectMocks
    private AgentAccountService service;

    private static UserEntity user(Long id) {
        UserEntity user = new UserEntity();
        user.setId(id);
        user.setEmail(EMAIL);
        return user;
    }

    private static AgentEntity agent(AgentStatus status) {
        AgentEntity agent = new AgentEntity();
        agent.setId(5L);
        agent.setUserId(9L);
        agent.setEmail(EMAIL);
        agent.setStatus(status);
        return agent;
    }

    @Test
    @DisplayName("a traveller who applies keeps their account, and it is not an agent account yet")
    void apply_existingTraveller_noSecondAccount() {
        UserEntity traveller = user(9L);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(traveller));
        when(agentRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        assertEquals("******234F", service.apply(EMAIL, FORM).maskedPan());

        ArgumentCaptor<AgentEntity> saved = ArgumentCaptor.forClass(AgentEntity.class);
        verify(agentRepository).saveAndFlush(saved.capture());
        assertEquals(9L, saved.getValue().getUserId());
        assertEquals(AgentStatus.PENDING, saved.getValue().getStatus());
        assertEquals("Shree Travels", saved.getValue().getAgencyName());
        assertEquals("919876543210", saved.getValue().getMobile());
        assertEquals(UserRole.TRAVELLER, traveller.getRole());
        verify(userRepository, never()).saveAndFlush(any());
        verify(mailService).newApplication(any());
    }

    @ParameterizedTest
    @DisplayName("applying again changes nothing while an application is waiting, approved or blocked")
    @EnumSource(value = AgentStatus.class, names = {"PENDING", "APPROVED", "BLOCKED"})
    void apply_again_isIgnored(AgentStatus status) {
        when(agentRepository.findByEmail(EMAIL)).thenReturn(Optional.of(agent(status)));

        assertEquals(status, service.apply(EMAIL, FORM).status());
        verify(agentRepository, never()).saveAndFlush(any());
        verifyNoInteractions(mailService);
    }

    @Test
    void apply_withoutGstAndPan_isRefused() {
        assertThrows(IllegalArgumentException.class,
                () -> service.apply(EMAIL, new AgentApplication("A", "B", "9876543210", "Surat", " ", null)));
        verifyNoInteractions(agentRepository, mailService);
    }

    @ParameterizedTest
    @EnumSource(value = AgentStatus.class, names = {"PENDING", "REJECTED", "BLOCKED"})
    void requireApproved_anyOtherStatus_isRefused(AgentStatus status) {
        when(loginSessionService.requireEmail("Bearer t")).thenReturn(EMAIL);
        when(agentRepository.findByEmail(EMAIL)).thenReturn(Optional.of(agent(status)));

        assertThrows(AgentRequiredException.class, () -> service.requireApproved("Bearer t"));
    }

    @Test
    void requireApproved_travellerWithoutApplication_isRefused() {
        when(loginSessionService.requireEmail("Bearer t")).thenReturn(EMAIL);
        when(agentRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        assertThrows(AgentRequiredException.class, () -> service.requireApproved("Bearer t"));
    }

    @Test
    @DisplayName("approving gives the role once and sends one email, even when pressed twice")
    void approve_twice() {
        AgentEntity agent = agent(AgentStatus.PENDING);
        UserEntity traveller = user(9L);
        when(agentRepository.findForChange(5L)).thenReturn(Optional.of(agent));
        when(userRepository.findById(9L)).thenReturn(Optional.of(traveller));

        service.decide(5L, Decision.APPROVE, "owner@example.com");
        service.decide(5L, Decision.APPROVE, "owner@example.com");

        assertEquals(AgentStatus.APPROVED, agent.getStatus());
        assertNotNull(agent.getApprovedAt());
        assertEquals("owner@example.com", agent.getDecidedBy());
        assertEquals(UserRole.AGENT, traveller.getRole());
        verify(mailService, times(1)).decided(agent, true);
    }

    @Test
    @DisplayName("unblocking someone who was never approved does not approve them")
    void unblock() {
        AgentEntity neverApproved = agent(AgentStatus.BLOCKED);
        when(agentRepository.findForChange(5L)).thenReturn(Optional.of(neverApproved));
        assertEquals(AgentStatus.PENDING, service.decide(5L, Decision.UNBLOCK, "o").status());

        AgentEntity approvedBefore = agent(AgentStatus.BLOCKED);
        approvedBefore.setApprovedAt(Instant.now());
        when(agentRepository.findForChange(5L)).thenReturn(Optional.of(approvedBefore));
        when(userRepository.findById(9L)).thenReturn(Optional.of(user(9L)));
        assertEquals(AgentStatus.APPROVED, service.decide(5L, Decision.UNBLOCK, "o").status());
        verify(mailService, never()).decided(any(), anyBoolean());
    }

    @Test
    void impossibleDecisions_areRefused() {
        when(agentRepository.findForChange(5L)).thenReturn(Optional.of(agent(AgentStatus.BLOCKED)));
        assertThrows(AgencyConflictException.class, () -> service.decide(5L, Decision.APPROVE, "o"));

        when(agentRepository.findForChange(5L)).thenReturn(Optional.of(agent(AgentStatus.APPROVED)));
        assertThrows(AgencyConflictException.class, () -> service.decide(5L, Decision.REJECT, "o"));
    }
}
