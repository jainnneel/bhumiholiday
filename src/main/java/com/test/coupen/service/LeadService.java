package com.test.coupen.service;

import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.dto.LeadBilling;
import com.test.coupen.dto.LeadPage;
import com.test.coupen.dto.LeadRequest;
import com.test.coupen.dto.LeadUpdateRequest;
import com.test.coupen.dto.LeadView;
import com.test.coupen.entity.LeadEntity;
import com.test.coupen.entity.LeadStatus;
import com.test.coupen.repository.LeadRepository;
import com.test.coupen.repository.LeadRepository.PhoneUse;
import com.test.coupen.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.criteria.Predicate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Saves enquiries and lets the admin work through them. */
@Service
public class LeadService {

    static final int MAX_PER_PHONE_PER_HOUR = 5;
    private static final int MAX_EXPORT_ROWS = 10_000;
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt", "id");
    private static final Logger log = LoggerFactory.getLogger(LeadService.class);

    private final LeadRepository leadRepository;
    private final UserRepository userRepository;
    private final LeadAlertService leadAlertService;

    public LeadService(LeadRepository leadRepository, UserRepository userRepository, LeadAlertService leadAlertService) {
        this.leadRepository = leadRepository;
        this.userRepository = userRepository;
        this.leadAlertService = leadAlertService;
    }

    /** The lead already saved for this request, for a double tap or a retry. */
    public Optional<String> findNumber(String requestId) {
        return leadRepository.findByRequestId(requestId.toLowerCase(Locale.ROOT)).map(LeadEntity::getEnquiryNumber);
    }

    /**
     * Saves the enquiry once, then tells the team. Not transactional on purpose: the lead has to be
     * stored before anything else happens, and a second save of the same request must fail alone.
     *
     * @return the enquiry number
     * @throws IllegalArgumentException when the details are not complete
     * @throws TooManyRequestsException when this phone number sent too many enquiries
     */
    public String create(LeadRequest request) {
        LeadEntity lead = toEntity(request);
        if (leadRepository.countByPhoneAndCreatedAtAfter(lead.getPhone(), Instant.now().minus(Duration.ofHours(1)))
                >= MAX_PER_PHONE_PER_HOUR) {
            throw new TooManyRequestsException("We already have several enquiries from this number.");
        }
        try {
            lead = leadRepository.saveAndFlush(lead);
        } catch (DataIntegrityViolationException e) {
            // The same request arrived twice at the same moment and the other one was saved.
            return findNumber(request.requestId()).orElseThrow(() -> e);
        }
        log.info("Lead saved | number={} source={}", lead.getEnquiryNumber(), lead.getSource());
        leadAlertService.send(views(List.of(lead)).get(0));
        return lead.getEnquiryNumber();
    }

    public LeadPage list(LeadStatus status, Boolean hasQuote, String search, int page, int size) {
        Page<LeadEntity> found = leadRepository.findAll(matching(status, hasQuote, search),
                PageRequest.of(page, size, NEWEST_FIRST));
        return new LeadPage(views(found.getContent()), page, found.getTotalPages(), found.getTotalElements());
    }

    public List<LeadView> export(LeadStatus status, Boolean hasQuote, String search) {
        return views(leadRepository.findAll(matching(status, hasQuote, search),
                PageRequest.of(0, MAX_EXPORT_ROWS, NEWEST_FIRST)).getContent());
    }

    @Transactional
    public LeadView update(Long id, LeadUpdateRequest change) {
        LeadEntity lead = leadRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("This lead does not exist."));
        if (change.status() != null) {
            lead.setStatus(change.status());
            if (change.status() == LeadStatus.CONTACTED && lead.getContactedAt() == null) {
                lead.setContactedAt(Instant.now());
            }
        }
        if (change.notes() != null) {
            lead.setNotes(textOrNull(change.notes()));
        }
        return views(List.of(lead)).get(0);
    }

    /**
     * Billing details of the customer account with this lead's email. Customers do not send them on
     * WhatsApp, so this is where staff find them for an invoice.
     */
    public LeadBilling billing(Long id) {
        LeadBilling billing = leadRepository.findById(id).map(LeadEntity::getEmail)
                .flatMap(email -> userRepository.findByEmail(email.toLowerCase(Locale.ROOT)))
                .map(user -> new LeadBilling(Stream.of(user.getFirstName(), user.getLastName())
                        .map(LeadService::textOrNull).filter(Objects::nonNull).collect(Collectors.joining(" ")),
                        user.getEmail(), textOrNull(user.getPhone()), textOrNull(user.getCompany()), textOrNull(user.getPan()),
                        textOrNull(user.getGst()), textOrNull(user.getAddress())))
                .orElseThrow(() -> new EntityNotFoundException("No customer account has the email of this enquiry."));
        log.info("Billing details shown to an admin | leadId={}", id);
        return billing;
    }

    /** With the earlier lead of the same phone number, so that two people do not answer one customer. */
    private List<LeadView> views(List<LeadEntity> leads) {
        if (leads.isEmpty()) {
            return List.of();
        }
        Map<String, TreeSet<Long>> idsByPhone = leadRepository
                .findByPhones(leads.stream().map(LeadEntity::getPhone).distinct().toList()).stream()
                .collect(Collectors.groupingBy(PhoneUse::getPhone, Collectors.mapping(PhoneUse::getId, Collectors.toCollection(TreeSet::new))));
        return leads.stream().map(lead -> {
            TreeSet<Long> ids = idsByPhone.get(lead.getPhone());
            Long earlier = ids == null ? null : ids.lower(lead.getId());
            return LeadView.from(lead, earlier == null ? null : LeadEntity.numberOf(earlier));
        }).toList();
    }

    /** Removes a lead for good, for a customer who asks us to. Doing it twice is not an error. */
    public void delete(Long id) {
        leadRepository.deleteById(id);
        log.info("Lead deleted by an admin | id={}", id);
    }

    private static LeadEntity toEntity(LeadRequest request) {
        boolean asksAboutTrip = request.source().isEnquiryForm();
        if (asksAboutTrip && request.hasQuote() == null) {
            throw new IllegalArgumentException("Please tell us whether you already have a quote.");
        }
        if (asksAboutTrip && !(hasLetter(request.from()) && hasLetter(request.to()))) {
            throw new IllegalArgumentException("Please tell us where you travel from and to.");
        }
        if (!hasLetter(request.name())) {
            throw new IllegalArgumentException("Please enter your name.");
        }
        String phone = PhoneNumberParser.parse(request.phone()).orElseThrow(() -> new IllegalArgumentException(
                "Please enter a 10-digit mobile number, or + and the country code for a number outside India."));

        Instant now = Instant.now();
        LeadEntity lead = new LeadEntity();
        lead.setRequestId(request.requestId().toLowerCase(Locale.ROOT));
        lead.setSource(request.source());
        lead.setPackageSlug(request.packageSlug());
        lead.setHasQuote(request.hasQuote());
        lead.setFromPlace(textOrNull(request.from()));
        lead.setToPlace(textOrNull(request.to()));
        lead.setTravelMonth(request.travelMonth());
        lead.setQuotedPrice(request.quotedPrice());
        lead.setBudget(request.budget());
        lead.setTravellers(request.travellers());
        lead.setCheckTrains(request.checkTrains());
        lead.setName(request.name().trim());
        lead.setPhone(phone);
        lead.setEmail(textOrNull(request.email()));
        lead.setDetails(textOrNull(request.details()));
        lead.setReplyPromise(textOrNull(request.replyPromise()));
        lead.setReplyBy(request.replyBy());
        lead.setConsentText(request.consentText().trim());
        lead.setConsentAt(now);
        lead.setCreatedAt(now);
        return lead;
    }

    /** Search matches part of a name, part of a phone number, or an enquiry number. */
    private static Specification<LeadEntity> matching(LeadStatus status, Boolean hasQuote, String search) {
        return (lead, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            if (status != null) {
                all.add(cb.equal(lead.get("status"), status.name()));
            }
            if (hasQuote != null) {
                all.add(cb.equal(lead.get("hasQuote"), hasQuote));
            }
            String text = textOrNull(search);
            if (text != null) {
                List<Predicate> any = new ArrayList<>();
                any.add(cb.like(cb.lower(lead.get("name")), '%' + escapeLike(text.toLowerCase(Locale.ROOT)) + '%', '\\'));
                String digits = text.replaceAll("\\D", "");
                boolean onlyNumber = text.toUpperCase(Locale.ROOT).replaceFirst("^ENQ", "").matches("[+\\d\\s().-]+");
                if (onlyNumber && !digits.isEmpty()) {
                    any.add(cb.like(lead.get("phone"), '%' + digits + '%'));
                    Long id = LeadEntity.idFromNumber(digits);
                    if (id != null) {
                        any.add(cb.equal(lead.get("id"), id));
                    }
                }
                all.add(cb.or(any.toArray(Predicate[]::new)));
            }
            return cb.and(all.toArray(Predicate[]::new));
        };
    }

    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** In any script: "Zoë" and "श्री" have letters, "123" and "@@" do not. */
    private static boolean hasLetter(String text) {
        return text != null && text.codePoints().anyMatch(Character::isLetter);
    }

    private static String textOrNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }
}
