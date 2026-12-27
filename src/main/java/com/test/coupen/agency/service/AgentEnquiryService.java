package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AdminEnquiryView;
import com.test.coupen.agency.dto.AgentBookingRequest;
import com.test.coupen.agency.dto.AgentEnquiryView;
import com.test.coupen.agency.dto.AgentTotalView;
import com.test.coupen.agency.dto.ConfirmRequest;
import com.test.coupen.agency.dto.IssueRequest;
import com.test.coupen.agency.dto.PageOf;
import com.test.coupen.agency.model.AgentCouponEntity;
import com.test.coupen.agency.model.AgentCouponRepository;
import com.test.coupen.agency.model.AgentEnquiryEntity;
import com.test.coupen.agency.model.AgentEnquiryRepository;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentPriceChangeEntity;
import com.test.coupen.agency.model.AgentPriceChangeRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.model.AgentTicketEntity;
import com.test.coupen.agency.model.AgentTicketRepository;
import com.test.coupen.agency.model.CouponState;
import com.test.coupen.agency.model.EnquiryStatus;
import com.test.coupen.agency.model.ServiceType;
import com.test.coupen.agency.service.AgencyConflictException.Code;
import com.test.coupen.agency.service.AgentPricing.Booking;
import com.test.coupen.agency.service.AgentPricing.Price;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Booking requests from agents, and what they do to a coupon: sending one reserves the coupon,
 * issuing uses it, cancelling or running out frees it.
 *
 * <p>Every change locks the request first and then its coupon, in one transaction. So limits hold
 * when requests arrive together, and doing a step twice counts once.</p>
 */
@Service
public class AgentEnquiryService {

    /** Airline tickets are far smaller. */
    public static final int MAX_TICKET_BYTES = 5 * 1024 * 1024;
    private static final Logger log = LoggerFactory.getLogger(AgentEnquiryService.class);

    private final AgentEnquiryRepository enquiryRepository;
    private final AgentCouponRepository couponRepository;
    private final AgentPriceChangeRepository priceChangeRepository;
    private final AgentTicketRepository ticketRepository;
    private final AgentRepository agentRepository;
    private final AgentCouponService couponService;
    private final AgentFareService fareService;
    private final AgencySettingsService settingsService;
    private final TransactionTemplate transaction;

    public AgentEnquiryService(AgentEnquiryRepository enquiryRepository, AgentCouponRepository couponRepository,
                               AgentPriceChangeRepository priceChangeRepository, AgentTicketRepository ticketRepository,
                               AgentRepository agentRepository,
                               AgentCouponService couponService, AgentFareService fareService,
                               AgencySettingsService settingsService, PlatformTransactionManager transactionManager) {
        this.enquiryRepository = enquiryRepository;
        this.couponRepository = couponRepository;
        this.priceChangeRepository = priceChangeRepository;
        this.ticketRepository = ticketRepository;
        this.agentRepository = agentRepository;
        this.couponService = couponService;
        this.fareService = fareService;
        this.settingsService = settingsService;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    // ── For the agent ──────────────────────────────────────────────────────────

    /** Saves the request once, however often it is sent, and reserves the coupon behind its price. */
    public AgentEnquiryView create(AgentEntity agent, AgentBookingRequest request) {
        Optional<AgentEnquiryEntity> before = enquiryRepository.findByRequestIdAndAgentId(request.requestId(), agent.getId());
        if (before.isPresent()) {
            return views(List.of(before.get())).get(0);
        }
        AgentEnquiryEntity enquiry = request.fareRef() != null ? fromFare(agent, request) : fromForm(request);
        enquiry.setRequestId(request.requestId());
        enquiry.setAgentId(agent.getId());
        enquiry.setCreatedAt(Instant.now());
        enquiry.setExpiresAt(Instant.now().plus(Duration.ofHours(settingsService.get().enquiryHours())));
        AgentEnquiryEntity saved;
        try {
            saved = transaction.execute(status -> {
                if (enquiry.getCouponId() != null) {
                    AgentCouponEntity coupon = lock(enquiry.getCouponId());
                    if (!coupon.worksOn(LocalDate.now(AgentCouponService.INDIA)) || !couponService.belongsTo(coupon, agent.getId())
                            || couponService.isUsedUp(coupon, agent.getId())) {
                        throw new AgencyConflictException(Code.SEARCH_AGAIN,
                                "The discount on this fare is not available any more. Please search again.");
                    }
                    enquiry.setCouponState(CouponState.RESERVED);
                }
                return enquiryRepository.saveAndFlush(enquiry);
            });
        } catch (DataIntegrityViolationException e) {
            // The same request arrived twice at the same moment and the other one was saved.
            saved = enquiryRepository.findByRequestIdAndAgentId(request.requestId(), agent.getId()).orElseThrow(() -> e);
        }
        log.info("Agent request saved | number={} service={}", saved.getNumber(), saved.getService());
        return views(List.of(saved)).get(0);
    }

    private AgentEnquiryEntity fromFare(AgentEntity agent, AgentBookingRequest request) {
        RememberedFare fare = fareService.recall(agent.getId(), request.fareRef());
        AgentEnquiryEntity enquiry = new AgentEnquiryEntity();
        enquiry.setService(ServiceType.FLIGHT);
        enquiry.setTrip(fare.trip());
        enquiry.setDetails(fare.details());
        enquiry.setPassengers(fare.passengers());
        enquiry.setPassengerNames(names(request.passengerNames(), fare.passengers()));
        enquiry.setOriginalPrice(fare.originalPrice());
        enquiry.setInfantFare(fare.infantFare());
        enquiry.setDiscount(fare.discount());
        enquiry.setFinalPrice(fare.finalPrice());
        enquiry.setCouponId(fare.couponId());
        enquiry.setCouponCode(fare.couponCode());
        return enquiry;
    }

    private static String names(List<String> typed, int passengers) {
        if (typed == null) {
            throw new IllegalArgumentException("We now need the name of every passenger. Please reload the page and send it again.");
        }
        List<String> names = typed.stream().filter(Objects::nonNull).map(name -> name.trim().replaceAll("\\s+", " "))
                .filter(name -> name.codePoints().anyMatch(Character::isLetter)).toList();
        if (names.size() != passengers || typed.size() != passengers) {
            throw new IllegalArgumentException("Please enter the name of every passenger.");
        }
        return String.join("\n", names);
    }

    private static AgentEnquiryEntity fromForm(AgentBookingRequest request) {
        if (request.service() == null || isBlank(request.trip()) || isBlank(request.details()) || request.travellers() == null) {
            throw new IllegalArgumentException("Please say where, when and for how many people.");
        }
        AgentEnquiryEntity enquiry = new AgentEnquiryEntity();
        enquiry.setService(request.service());
        enquiry.setTrip(request.trip().trim());
        enquiry.setDetails(request.details().trim());
        enquiry.setPassengers(request.travellers());
        return enquiry;
    }

    public PageOf<AgentEnquiryView> listForAgent(Long agentId, int page, int size) {
        enquiryRepository.expire(Instant.now());
        Page<AgentEnquiryEntity> found = enquiryRepository.findByAgentIdOrderByIdDesc(agentId, PageRequest.of(page, size));
        return new PageOf<>(views(found.getContent()), page, found.getTotalPages(), found.getTotalElements());
    }

    /** An agent takes back a request we have not answered yet. Its coupon becomes free again. */
    public AgentEnquiryView cancelByAgent(Long agentId, Long id) {
        return views(List.of(change(id, enquiry -> {
            if (!enquiry.getAgentId().equals(agentId)) {
                throw notFound(); // the same answer as for a number that does not exist
            }
            if (enquiry.getStatus() == EnquiryStatus.CONFIRMED) {
                throw new AgencyConflictException(Code.NOT_ALLOWED, "We have already confirmed this fare. Please message us to cancel it.");
            }
            cancel(enquiry);
        }))).get(0);
    }

    /** The file of an issued booking, for the agent who made it. */
    public byte[] ticketForAgent(Long agentId, Long id) {
        return enquiryRepository.findById(id)
                .filter(enquiry -> enquiry.getAgentId().equals(agentId) && enquiry.getStatus() == EnquiryStatus.ISSUED)
                .flatMap(enquiry -> ticketRepository.findById(id)).map(AgentTicketEntity::getPdf)
                .orElseThrow(AgentEnquiryService::notFound);
    }

    // ── For the admin ──────────────────────────────────────────────────────────

    public byte[] ticket(Long id) {
        return ticketRepository.findById(id).map(AgentTicketEntity::getPdf).orElseThrow(AgentEnquiryService::notFound);
    }

    /** Adds the ticket or voucher to an issued booking, or replaces it. */
    public AdminEnquiryView saveTicket(Long id, byte[] pdf) {
        if (pdf.length > MAX_TICKET_BYTES) {
            throw new IllegalArgumentException("This file is larger than 5 MB.");
        }
        if (!new String(pdf, 0, Math.min(pdf.length, 5), StandardCharsets.ISO_8859_1).equals("%PDF-")) {
            throw new IllegalArgumentException("Please choose a PDF file.");
        }
        return adminView(change(id, enquiry -> {
            if (enquiry.getStatus() != EnquiryStatus.ISSUED) {
                throw new AgencyConflictException(Code.NOT_ALLOWED, "Mark the booking as issued first.");
            }
            AgentTicketEntity ticket = new AgentTicketEntity();
            ticket.setEnquiryId(id);
            ticket.setPdf(pdf);
            ticket.setSavedAt(Instant.now());
            ticketRepository.save(ticket);
        }));
    }

    /** @param number an enquiry number, or null for all */
    public PageOf<AdminEnquiryView> listForAdmin(EnquiryStatus status, String number, int page, int size) {
        enquiryRepository.expire(Instant.now());
        if (!isBlank(number)) {
            String digits = number.replaceAll("\\D", "");
            List<AgentEnquiryEntity> one = digits.isEmpty() || digits.length() > 12 ? List.of()
                    : enquiryRepository.findById(Long.parseLong(digits) - 10_000).map(List::of).orElse(List.of());
            return new PageOf<>(adminViews(one), 0, 1, one.size());
        }
        Page<AgentEnquiryEntity> found = status == null
                ? enquiryRepository.findAllByOrderByIdDesc(PageRequest.of(page, size))
                : enquiryRepository.findByStatusOrderByIdDesc(status.name(), PageRequest.of(page, size));
        return new PageOf<>(adminViews(found.getContent()), page, found.getTotalPages(), found.getTotalElements());
    }

    /**
     * Our team confirms the price, or enters the price the airline or hotel asks now. A new price is
     * worked out again with the coupon the request already has, and the old one stays in the history.
     */
    public AdminEnquiryView confirm(Long id, ConfirmRequest request, String adminEmail) {
        return adminView(change(id, enquiry -> {
            requireOpen(enquiry);
            BigDecimal fare = request.fare() != null ? request.fare() : enquiry.getOriginalPrice();
            if (fare == null) {
                throw new IllegalArgumentException("Enter the price first.");
            }
            boolean sameFare = enquiry.getOriginalPrice() != null && fare.compareTo(enquiry.getOriginalPrice()) == 0;
            if (request.dropCoupon()) {
                setPrice(enquiry, new Price(fare, BigDecimal.ZERO, fare, null, null), adminEmail);
            } else if (sameFare) {
                takeCouponBack(enquiry);
            } else {
                setPrice(enquiry, reprice(enquiry, fare), adminEmail);
            }
            enquiry.setStatus(EnquiryStatus.CONFIRMED);
        }));
    }

    /** The ticket or voucher is out. Only now does the coupon count as used. */
    public AdminEnquiryView issue(Long id, IssueRequest request) {
        return adminView(change(id, enquiry -> {
            if (!isBlank(request.pnr())) {
                enquiry.setPnr(bookingCode(request.pnr()));
            }
            if (enquiry.getStatus() != EnquiryStatus.ISSUED) {
                requireOpen(enquiry);
                if (enquiry.getFinalPrice() == null) {
                    throw new IllegalArgumentException("Enter and confirm the price first.");
                }
                if (enquiry.getService() == ServiceType.FLIGHT && enquiry.getPnr() == null) {
                    throw new IllegalArgumentException("Enter the PNR first.");
                }
                takeCouponBack(enquiry);
            }
            if (request.cost() != null) {
                enquiry.setCost(request.cost());
                BigDecimal minimum = settingsService.get().minProfit();
                if (minimum != null && enquiry.getProfit().compareTo(minimum) < 0 && !request.acceptLowProfit()) {
                    throw new AgencyConflictException(Code.LOW_PROFIT, "This booking earns Rs. "
                            + enquiry.getProfit().stripTrailingZeros().toPlainString() + ", less than your minimum of Rs. "
                            + minimum.stripTrailingZeros().toPlainString() + ".");
                }
            }
            if (enquiry.getStatus() != EnquiryStatus.ISSUED) {
                enquiry.setStatus(EnquiryStatus.ISSUED);
                enquiry.setIssuedAt(Instant.now());
                if (enquiry.getCouponState() == CouponState.RESERVED) {
                    enquiry.setCouponState(CouponState.USED);
                }
            }
        }));
    }

    public AdminEnquiryView cancel(Long id) {
        return adminView(change(id, this::cancel));
    }

    private void cancel(AgentEnquiryEntity enquiry) {
        if (enquiry.getStatus() == EnquiryStatus.CANCELLED) {
            return;
        }
        requireOpen(enquiry);
        enquiry.setStatus(EnquiryStatus.CANCELLED);
        if (enquiry.getCouponState() == CouponState.RESERVED) {
            enquiry.setCouponState(CouponState.RELEASED);
        }
    }

    /** "ABC123, DEF456". An airline makes one for each passenger when they are booked apart. */
    private static String bookingCode(String typed) {
        String code = typed.trim().toUpperCase(Locale.ROOT);
        if (!code.matches("[A-Z0-9][A-Z0-9 ,/-]{2,119}")) {
            throw new IllegalArgumentException("A PNR has only letters and numbers. Separate several with commas.");
        }
        return code;
    }

    public List<AgentTotalView> totals() {
        enquiryRepository.expire(Instant.now());
        Map<Long, AgentEntity> agents = byId(agentRepository.findAll());
        return enquiryRepository.totals().stream()
                .map(t -> new AgentTotalView(t.getAgentId(), agents.get(t.getAgentId()).getAgencyName(), t.getIssued(),
                        t.getIssuedDiscount(), t.getReservedDiscount(), t.getWithCost() == 0 ? null : t.getProfit(),
                        t.getIssued() - t.getWithCost()))
                .sorted((a, b) -> b.issuedDiscount().compareTo(a.issuedDiscount()))
                .toList();
    }

    // ── Shared steps ───────────────────────────────────────────────────────────

    private AgentEnquiryEntity change(Long id, Consumer<AgentEnquiryEntity> step) {
        AgentEnquiryEntity changed = transaction.execute(status -> {
            enquiryRepository.expire(Instant.now());
            AgentEnquiryEntity enquiry = enquiryRepository.findForChange(id)
                    .orElseThrow(AgentEnquiryService::notFound);
            step.accept(enquiry);
            return enquiryRepository.saveAndFlush(enquiry);
        });
        log.info("Agent request changed | number={} status={} coupon={}", changed.getNumber(), changed.getStatus(), changed.getCouponState());
        return changed;
    }

    private AdminEnquiryView adminView(AgentEnquiryEntity enquiry) {
        return adminViews(List.of(enquiry)).get(0);
    }

    private static EntityNotFoundException notFound() {
        return new EntityNotFoundException("This request does not exist.");
    }

    private static void requireOpen(AgentEnquiryEntity enquiry) {
        if (!enquiry.getStatus().isOpen()) {
            throw new AgencyConflictException(Code.NOT_ALLOWED, enquiry.getStatus() == EnquiryStatus.ISSUED
                    ? "This booking is already issued." : "This request is already cancelled.");
        }
    }

    private AgentCouponEntity lock(Long couponId) {
        return couponRepository.findForReserving(couponId)
                .orElseThrow(() -> new IllegalStateException("Coupon " + couponId + " is missing"));
    }

    /**
     * Reserves the coupon of a request that had run out, if its limits still allow it. A coupon that
     * is still reserved stays valid for its request, even when it expired or was stopped since.
     */
    private void takeCouponBack(AgentEnquiryEntity enquiry) {
        boolean lost = enquiry.getCouponState() == CouponState.RELEASED && enquiry.getDiscount().signum() > 0;
        if (lost) {
            reserveAgain(enquiry);
        }
    }

    private AgentCouponEntity reserveAgain(AgentEnquiryEntity enquiry) {
        AgentCouponEntity coupon = lock(enquiry.getCouponId());
        if (enquiry.getCouponState() != CouponState.RESERVED) {
            if (couponService.isUsedUp(coupon, enquiry.getAgentId())) {
                throw new AgencyConflictException(Code.COUPON_GONE,
                        "The coupon of this request was freed when it expired, and has reached its limit since.");
            }
            enquiry.setCouponState(CouponState.RESERVED);
        }
        return coupon;
    }

    private Price reprice(AgentEnquiryEntity enquiry, BigDecimal fare) {
        BigDecimal infantFare = enquiry.getInfantFare() == null ? BigDecimal.ZERO : enquiry.getInfantFare().min(fare);
        Booking booking = new Booking(fare, infantFare, enquiry.getPassengers());
        BigDecimal maxPercent = settingsService.get().maxPercent(enquiry.getService());
        if (enquiry.getCouponId() != null) {
            return AgentPricing.with(reserveAgain(enquiry), booking, maxPercent);
        }
        Price price = AgentPricing.best(couponService.held(enquiry.getAgentId()), enquiry.getService(), booking, maxPercent);
        // Looked up without a lock, so check once more now that nobody else can take the last use.
        if (price.coupon() != null && couponService.isUsedUp(lock(price.coupon().getId()), enquiry.getAgentId())) {
            throw new AgencyConflictException(Code.NOT_ALLOWED, "Someone used this coupon a moment ago. Please try again.");
        }
        return price;
    }

    private void setPrice(AgentEnquiryEntity enquiry, Price price, String adminEmail) {
        if (enquiry.getFinalPrice() != null) {
            AgentPriceChangeEntity old = new AgentPriceChangeEntity();
            old.setEnquiryId(enquiry.getId());
            old.setOriginalPrice(enquiry.getOriginalPrice());
            old.setDiscount(enquiry.getDiscount());
            old.setFinalPrice(enquiry.getFinalPrice());
            old.setChangedAt(Instant.now());
            old.setChangedBy(adminEmail);
            priceChangeRepository.save(old);
        }
        enquiry.setOriginalPrice(price.original());
        enquiry.setDiscount(price.discount());
        enquiry.setFinalPrice(price.agentPrice());
        if (price.coupon() != null) {
            enquiry.setCouponId(price.coupon().getId());
            enquiry.setCouponCode(price.coupon().getCode());
            enquiry.setCouponState(CouponState.RESERVED);
        } else if (enquiry.getCouponId() != null) {
            enquiry.setCouponState(CouponState.RELEASED);
        }
    }

    private List<AgentEnquiryView> views(List<AgentEnquiryEntity> enquiries) {
        if (enquiries.isEmpty()) {
            return List.of();
        }
        List<Long> ids = enquiries.stream().map(AgentEnquiryEntity::getId).toList();
        Map<Long, List<AgentPriceChangeEntity>> changes = priceChangeRepository.findByEnquiryIdInOrderById(ids)
                .stream().collect(Collectors.groupingBy(AgentPriceChangeEntity::getEnquiryId));
        Set<Long> withTicket = ticketRepository.findEnquiryIds(ids);
        return enquiries.stream().map(e -> AgentEnquiryView.from(e, changes.getOrDefault(e.getId(), List.of()),
                withTicket.contains(e.getId()))).toList();
    }

    private List<AdminEnquiryView> adminViews(List<AgentEnquiryEntity> enquiries) {
        Map<Long, AgentEntity> agents = byId(agentRepository.findAllById(
                enquiries.stream().map(AgentEnquiryEntity::getAgentId).distinct().toList()));
        Map<Long, AgentEnquiryEntity> entities = enquiries.stream()
                .collect(Collectors.toMap(AgentEnquiryEntity::getId, Function.identity()));
        return views(enquiries).stream().map(view -> {
            AgentEnquiryEntity e = entities.get(view.id());
            AgentEntity agent = agents.get(e.getAgentId());
            return new AdminEnquiryView(view, agent.getId(), agent.getAgencyName(), agent.getContactPerson(), agent.getMobile(),
                    agent.getEmail(), e.getCost(), e.getProfit());
        }).toList();
    }

    private static Map<Long, AgentEntity> byId(Collection<AgentEntity> agents) {
        return agents.stream().collect(Collectors.toMap(AgentEntity::getId, Function.identity()));
    }

    private static boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
