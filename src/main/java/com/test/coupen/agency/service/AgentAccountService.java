package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AgentApplication;
import com.test.coupen.agency.dto.AgentGroupDto;
import com.test.coupen.agency.dto.AgentView;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentGroupEntity;
import com.test.coupen.agency.model.AgentGroupRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.model.AgentStatus;
import com.test.coupen.agency.service.AgencyConflictException.Code;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.PhoneNumberParser;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/** Who is a travel agent, and who may see agent prices. */
@Service
public class AgentAccountService {

    /** What an admin can do with an agent. */
    public enum Decision {
        APPROVE, REJECT, BLOCK, UNBLOCK
    }

    private static final Logger log = LoggerFactory.getLogger(AgentAccountService.class);

    private final AgentRepository agentRepository;
    private final AgentGroupRepository groupRepository;
    private final UserRepository userRepository;
    private final LoginSessionService loginSessionService;
    private final AdminAccessService adminAccessService;
    private final AgentMailService mailService;
    private final TransactionTemplate transaction;

    public AgentAccountService(AgentRepository agentRepository, AgentGroupRepository groupRepository,
                               UserRepository userRepository, LoginSessionService loginSessionService,
                               AdminAccessService adminAccessService, AgentMailService mailService,
                               PlatformTransactionManager transactionManager) {
        this.agentRepository = agentRepository;
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
        this.loginSessionService = loginSessionService;
        this.adminAccessService = adminAccessService;
        this.mailService = mailService;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    /**
     * The signed-in approved agent. The status is read on every request, so blocking someone also
     * stops the sessions they already have.
     *
     * @throws com.test.coupen.auth.LoginRequiredException when nobody is signed in
     * @throws AgentRequiredException for everyone who is not approved right now
     */
    public AgentEntity requireApproved(String authorization) {
        String email = loginSessionService.requireEmail(authorization);
        return agentRepository.findByEmail(email)
                .filter(agent -> agent.getStatus() == AgentStatus.APPROVED)
                .orElseThrow(AgentRequiredException::new);
    }

    public Optional<AgentView> find(String email) {
        return agentRepository.findByEmail(email).map(AgentView::from);
    }

    /**
     * Saves an application for the account with this email. A traveller keeps their account; someone
     * new gets one. Sending the form twice saves it once.
     *
     * @param email from the sign-in, so it was proved with a code
     */
    public AgentView apply(String email, AgentApplication form) {
        String mobile = PhoneNumberParser.parse(form.mobile()).orElseThrow(() -> new IllegalArgumentException(
                "Please enter a 10-digit mobile number, or + and the country code for a number outside India."));
        String gst = textOrNull(form.gst());
        String pan = textOrNull(form.pan());
        if (gst == null && pan == null) {
            throw new IllegalArgumentException("Please enter your GST number or your PAN.");
        }
        if (adminAccessService.isAdmin(email)) {
            throw new AgencyConflictException(Code.NOT_ALLOWED, "This is an admin account. Please apply with another email.");
        }

        AgentEntity saved;
        try {
            saved = transaction.execute(status -> {
                Optional<AgentEntity> before = agentRepository.findByEmail(email);
                if (before.isPresent() && before.get().getStatus() != AgentStatus.REJECTED) {
                    return null;
                }
                UserEntity user = userRepository.findByEmail(email).orElseGet(() -> newAccount(email, form, mobile));
                AgentEntity agent = before.orElseGet(AgentEntity::new);
                agent.setUserId(user.getId());
                agent.setEmail(email);
                agent.setAgencyName(form.agencyName().trim());
                agent.setContactPerson(form.contactPerson().trim());
                agent.setMobile(mobile);
                agent.setCity(form.city().trim());
                agent.setGst(gst);
                agent.setPan(pan);
                agent.setStatus(AgentStatus.PENDING);
                agent.setAppliedAt(Instant.now());
                return agentRepository.saveAndFlush(agent);
            });
        } catch (DataIntegrityViolationException e) {
            saved = null; // the same form arrived twice at once, and the other one was saved
        }
        if (saved == null) {
            return find(email).orElseThrow(() -> new IllegalStateException("The application was not saved"));
        }
        log.info("Agent application saved | agent={}", saved.getId());
        mailService.newApplication(saved);
        return AgentView.from(saved);
    }

    private UserEntity newAccount(String email, AgentApplication form, String mobile) {
        UserEntity user = new UserEntity();
        user.setEmail(email);
        user.setFirstName(form.contactPerson().trim());
        user.setPhone(mobile);
        user.setCompany(form.agencyName().trim());
        return userRepository.saveAndFlush(user);
    }

    public List<AgentView> list() {
        return agentRepository.findAllByOrderByAppliedAtDesc().stream().map(AgentView::from).toList();
    }

    public AgentView get(Long id) {
        return agentRepository.findById(id).map(AgentView::from)
                .orElseThrow(() -> new EntityNotFoundException("This agent does not exist."));
    }

    /** Doing the same thing twice changes nothing and sends no second email. */
    public AgentView decide(Long id, Decision decision, String adminEmail) {
        AgentStatus[] before = new AgentStatus[1];
        AgentEntity agent = transaction.execute(status -> {
            AgentEntity found = agentRepository.findForChange(id)
                    .orElseThrow(() -> new EntityNotFoundException("This agent does not exist."));
            before[0] = found.getStatus();
            AgentStatus next = next(found, decision);
            if (next != found.getStatus()) {
                found.setStatus(next);
                found.setDecidedAt(Instant.now());
                found.setDecidedBy(adminEmail);
                if (next == AgentStatus.APPROVED) {
                    if (found.getApprovedAt() == null) {
                        found.setApprovedAt(Instant.now());
                    }
                    makeAgent(found.getUserId());
                }
            }
            return found;
        });
        if (agent.getStatus() != before[0]) {
            log.info("Agent decision | agent={} from={} to={}", id, before[0], agent.getStatus());
            if (decision == Decision.APPROVE || decision == Decision.REJECT) {
                mailService.decided(agent, decision == Decision.APPROVE);
            }
        }
        return AgentView.from(agent);
    }

    private static AgentStatus next(AgentEntity agent, Decision decision) {
        AgentStatus now = agent.getStatus();
        return switch (decision) {
            case APPROVE -> {
                if (now == AgentStatus.BLOCKED) {
                    throw new AgencyConflictException(Code.NOT_ALLOWED, "This agent is blocked. Unblock them first.");
                }
                yield AgentStatus.APPROVED;
            }
            case REJECT -> {
                if (now == AgentStatus.APPROVED || now == AgentStatus.BLOCKED) {
                    throw new AgencyConflictException(Code.NOT_ALLOWED, "Only a waiting application can be rejected. Block this agent instead.");
                }
                yield AgentStatus.REJECTED;
            }
            case BLOCK -> AgentStatus.BLOCKED;
            // Someone blocked before any approval goes back to waiting, not straight to agent prices.
            case UNBLOCK -> now != AgentStatus.BLOCKED ? now
                    : agent.getApprovedAt() == null ? AgentStatus.PENDING : AgentStatus.APPROVED;
        };
    }

    /** The account the agent already had becomes the agent's account. An admin stays an admin. */
    private void makeAgent(Long userId) {
        userRepository.findById(userId)
                .filter(user -> user.getRole() != UserRole.ADMIN)
                .ifPresent(user -> user.setRole(UserRole.AGENT));
    }

    public List<AgentGroupDto> groups() {
        return groupRepository.findAllByOrderByName().stream().map(AgentGroupDto::from).toList();
    }

    /** @param id null to create a group */
    public AgentGroupDto saveGroup(Long id, AgentGroupDto change) {
        Set<Long> members = new HashSet<>(change.agentIds());
        if (agentRepository.findAllById(members).size() != members.size()) {
            throw new IllegalArgumentException("One of these agents does not exist any more. Reload the page.");
        }
        try {
            return transaction.execute(status -> {
                AgentGroupEntity group = id == null ? new AgentGroupEntity() : groupRepository.findById(id)
                        .orElseThrow(() -> new EntityNotFoundException("This group does not exist."));
                group.setName(change.name().trim());
                group.setAgentIds(members);
                return AgentGroupDto.from(groupRepository.saveAndFlush(group));
            });
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Another group has this name.");
        }
    }

    private static String textOrNull(String text) {
        return text == null || text.isBlank() ? null : text.trim().toUpperCase(Locale.ROOT);
    }
}
