package com.test.coupen.service;

import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.dto.LeadRequest;
import com.test.coupen.dto.LeadUpdateRequest;
import com.test.coupen.dto.LeadView;
import com.test.coupen.entity.LeadEntity;
import com.test.coupen.entity.LeadSource;
import com.test.coupen.entity.LeadStatus;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.LeadRepository;
import com.test.coupen.repository.LeadRepository.PhoneUse;
import com.test.coupen.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LeadServiceTest {

    private static final String REQUEST_ID = "6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10";

    @Mock
    private LeadRepository repository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private LeadAlertService alerts;

    @InjectMocks
    private LeadService service;

    private static final Instant REPLY_BY = Instant.parse("2026-12-28T04:00:00Z");

    static LeadRequest request(LeadSource source, Boolean hasQuote, String from, String to, String phone) {
        return request(source, hasQuote, from, to, phone, " Asha Patel ");
    }

    private static LeadRequest request(LeadSource source, Boolean hasQuote, String from, String to, String phone, String name) {
        return new LeadRequest(REQUEST_ID, source, null, hasQuote, from, to, "2027-03", new BigDecimal("185000"), null,
                4, false, name, phone, null, null, true, "You can contact me.", "by 9:30 am tomorrow", null, REPLY_BY);
    }

    private static PhoneUse use(long id, String phone) {
        return new PhoneUse() {
            @Override
            public Long getId() {
                return id;
            }

            @Override
            public String getPhone() {
                return phone;
            }
        };
    }

    private static LeadEntity saved(long id) {
        LeadEntity lead = new LeadEntity();
        lead.setId(id);
        lead.setRequestId(REQUEST_ID);
        lead.setSource(LeadSource.HOMEPAGE);
        lead.setPhone("919876543210");
        lead.setCreatedAt(Instant.now());
        return lead;
    }

    @Test
    @DisplayName("the lead is saved first, then the team hears about it, and the customer gets a number")
    void create_savesThenAlerts() {
        when(repository.saveAndFlush(any())).thenAnswer(call -> {
            verifyNoInteractions(alerts);
            LeadEntity lead = call.getArgument(0);
            lead.setId(234L);
            return lead;
        });

        assertEquals("ENQ-10234", service.create(request(LeadSource.HOMEPAGE, true, " Ahmedabad ", "Vietnam", "98765 43210")));

        ArgumentCaptor<LeadEntity> stored = ArgumentCaptor.forClass(LeadEntity.class);
        verify(repository).saveAndFlush(stored.capture());
        LeadEntity lead = stored.getValue();
        assertEquals("919876543210", lead.getPhone());
        assertEquals("Asha Patel", lead.getName());
        assertEquals("Ahmedabad", lead.getFromPlace());
        assertEquals(new BigDecimal("185000"), lead.getQuotedPrice());
        assertEquals(LeadStatus.NEW, lead.getStatus());
        assertEquals("You can contact me.", lead.getConsentText());
        assertNotNull(lead.getConsentAt());
        assertEquals(REPLY_BY, lead.getReplyBy());
        verify(alerts).send(any(LeadView.class));
    }

    @Test
    @DisplayName("two taps at the same moment: the second one gets the first one's number and no second alert")
    void create_sameRequestTwice_savesOnce() {
        when(repository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("duplicate request_id"));
        when(repository.findByRequestId(REQUEST_ID)).thenReturn(Optional.of(saved(234)));

        assertEquals("ENQ-10234", service.create(request(LeadSource.HOMEPAGE, true, "Ahmedabad", "Vietnam", "9876543210")));
        verifyNoInteractions(alerts);
    }

    @Test
    void create_tooManyFromOneNumber_isRefused() {
        when(repository.countByPhoneAndCreatedAtAfter(eq("919876543210"), any())).thenReturn(5L);

        assertThrows(TooManyRequestsException.class,
                () -> service.create(request(LeadSource.HOMEPAGE, true, "Ahmedabad", "Vietnam", "9876543210")));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void create_incompleteEnquiry_isRefused() {
        assertThrows(IllegalArgumentException.class, () -> service.create(request(LeadSource.HOMEPAGE, null, "Ahmedabad", "Vietnam", "9876543210")));
        assertThrows(IllegalArgumentException.class, () -> service.create(request(LeadSource.CHECK_MY_QUOTE, true, "Ahmedabad", " ", "9876543210")));
        assertThrows(IllegalArgumentException.class, () -> service.create(request(LeadSource.HOMEPAGE, true, "Ahmedabad", "Vietnam", "12345")));
        verifyNoInteractions(repository, alerts);
    }

    @Test
    @DisplayName("a name or place needs a letter, in any script")
    void create_withoutLetters_isRefused() {
        for (String name : List.of("1234", "@@@", "  ")) {
            assertThrows(IllegalArgumentException.class,
                    () -> service.create(request(LeadSource.CONTACT, null, null, null, "9876543210", name)));
        }
        assertThrows(IllegalArgumentException.class, () -> service.create(request(LeadSource.HOMEPAGE, true, "Ahmedabad", "12345", "9876543210")));
        verifyNoInteractions(repository, alerts);

        when(repository.saveAndFlush(any())).thenAnswer(call -> {
            ((LeadEntity) call.getArgument(0)).setId(1L);
            return call.getArgument(0);
        });
        for (String name : List.of("Zoë O'Brien", "श्री शर्मा")) {
            assertEquals("ENQ-10001", service.create(request(LeadSource.CONTACT, null, null, null, "9876543210", name)));
        }
    }

    @Test
    @DisplayName("a lead names the one the same number sent before it")
    void views_markRepeats() {
        LeadEntity third = saved(9);
        when(repository.findById(9L)).thenReturn(Optional.of(third));
        when(repository.findByPhones(List.of("919876543210")))
                .thenReturn(List.of(use(12, "919876543210"), use(3, "919876543210"), use(6, "919876543210"), use(9, "919876543210")));

        assertEquals("ENQ-10006", service.update(9L, new LeadUpdateRequest(LeadStatus.LOST, null)).sameNumberAs());

        when(repository.findByPhones(List.of("919876543210"))).thenReturn(List.of(use(9, "919876543210")));
        assertNull(service.update(9L, new LeadUpdateRequest(LeadStatus.LOST, null)).sameNumberAs());
    }

    @Test
    void billing_comesFromTheCustomersAccount() {
        LeadEntity lead = saved(9);
        lead.setEmail("Asha@Example.com");
        UserEntity asha = new UserEntity();
        asha.setFirstName("Asha");
        asha.setLastName("");
        asha.setEmail("asha@example.com");
        asha.setPan("ABCDE1234F");
        when(repository.findById(9L)).thenReturn(Optional.of(lead));
        when(repository.findById(8L)).thenReturn(Optional.of(saved(8)));
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(asha));

        assertEquals("ABCDE1234F", service.billing(9L).pan());
        assertEquals("Asha", service.billing(9L).name());
        assertNull(service.billing(9L).gst());
        assertThrows(EntityNotFoundException.class, () -> service.billing(8L));
    }

    @Test
    void create_contactForm_needsNoTrip() {
        when(repository.saveAndFlush(any())).thenAnswer(call -> {
            ((LeadEntity) call.getArgument(0)).setId(1L);
            return call.getArgument(0);
        });

        assertEquals("ENQ-10001", service.create(request(LeadSource.CONTACT, null, null, null, "9876543210")));
    }

    @Test
    @DisplayName("the time of the first contact is kept when the status moves back and forth")
    void update_contactedAtIsSetOnce() {
        LeadEntity lead = saved(1);
        when(repository.findById(1L)).thenReturn(Optional.of(lead));

        assertNull(service.update(1L, new LeadUpdateRequest(LeadStatus.QUOTED, null)).contactedAt());
        Instant first = service.update(1L, new LeadUpdateRequest(LeadStatus.CONTACTED, null)).contactedAt();
        assertNotNull(first);
        service.update(1L, new LeadUpdateRequest(LeadStatus.NEW, null));
        assertEquals(first, service.update(1L, new LeadUpdateRequest(LeadStatus.CONTACTED, null)).contactedAt());
    }

    @Test
    void update_changesOnlyWhatWasSent() {
        LeadEntity lead = saved(1);
        lead.setNotes("Wants a window seat");
        when(repository.findById(1L)).thenReturn(Optional.of(lead));

        assertEquals("Wants a window seat", service.update(1L, new LeadUpdateRequest(LeadStatus.LOST, null)).notes());
        LeadView changed = service.update(1L, new LeadUpdateRequest(null, "  "));
        assertNull(changed.notes());
        assertEquals(LeadStatus.LOST, changed.status());
    }

    @Test
    void update_unknownLead_isNotFound() {
        when(repository.findById(9L)).thenReturn(Optional.empty());
        assertThrows(EntityNotFoundException.class, () -> service.update(9L, new LeadUpdateRequest(LeadStatus.LOST, null)));
    }

    @Test
    void enquiryNumber_andBack() {
        assertEquals(234L, LeadEntity.idFromNumber("10234"));
        assertNull(LeadEntity.idFromNumber("10000"));
        assertNull(LeadEntity.idFromNumber("9876"));
        assertNull(LeadEntity.idFromNumber("99999999999999999999"));
    }
}
