package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AgencySettingsDto;
import com.test.coupen.agency.dto.AgentCouponRequest;
import com.test.coupen.agency.dto.AgentCouponView;
import com.test.coupen.agency.model.AgentCouponEntity;
import com.test.coupen.agency.model.AgentCouponRepository;
import com.test.coupen.agency.model.AgentEnquiryRepository;
import com.test.coupen.agency.model.AgentEnquiryRepository.CouponUse;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentGroupEntity;
import com.test.coupen.agency.model.AgentGroupRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.service.AgentPricing.Option;
import com.test.coupen.service.CoupenService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Agent coupons: made and stopped by the admin, applied by the server. Agents never type a code. */
@Service
@RequiredArgsConstructor
public class AgentCouponService {

    static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final long NO_AGENT = -1;

    private final AgentCouponRepository couponRepository;
    private final AgentEnquiryRepository enquiryRepository;
    private final AgentRepository agentRepository;
    private final AgentGroupRepository groupRepository;
    private final CoupenService travellerCoupons;
    private final AgencySettingsService settingsService;

    /** What this agent holds today, with limits looked up in one query. */
    public List<Option> held(Long agentId) {
        List<AgentCouponEntity> coupons = couponRepository.findUsable(agentId, LocalDate.now(INDIA));
        Map<Long, CouponUse> uses = uses(coupons, agentId);
        return coupons.stream().map(coupon -> new Option(coupon, isUsedUp(coupon, uses.get(coupon.getId())))).toList();
    }

    public List<AgentCouponView> listForAgent(Long agentId) {
        List<AgentCouponEntity> coupons = couponRepository.findUsable(agentId, LocalDate.now(INDIA));
        Map<Long, CouponUse> uses = uses(coupons, agentId);
        AgencySettingsDto settings = settingsService.get();
        // A limit of 0 switches discounts off, so those coupons give nothing at the moment.
        return coupons.stream().filter(c -> settings.maxPercent(c.getService()).signum() > 0)
                .map(c -> AgentCouponView.forAgent(c, usesLeft(c, uses.get(c.getId())), settings.maxPercent(c.getService()))).toList();
    }

    public List<AgentCouponView> listForAdmin() {
        List<AgentCouponEntity> coupons = couponRepository.findAllByOrderByIdDesc();
        Map<Long, CouponUse> uses = uses(coupons, NO_AGENT);
        Map<Long, String> agents = agentRepository.findAll().stream()
                // Two agencies can have the same name.
                .collect(Collectors.toMap(AgentEntity::getId, agent -> agent.getAgencyName() + " (" + agent.getEmail() + ")"));
        Map<Long, String> groups = groupRepository.findAll().stream()
                .collect(Collectors.toMap(AgentGroupEntity::getId, AgentGroupEntity::getName));
        return coupons.stream().map(c -> AgentCouponView.forAdmin(c,
                c.getAgentId() != null ? agents.get(c.getAgentId()) : groups.get(c.getGroupId()),
                uses.containsKey(c.getId()) ? uses.get(c.getId()).getTotal() : 0)).toList();
    }

    public void create(AgentCouponRequest request) {
        if ((request.agentId() == null) == (request.groupId() == null)) {
            throw new IllegalArgumentException("Choose one agent or one group for this coupon.");
        }
        if (request.agentId() != null ? !agentRepository.existsById(request.agentId()) : !groupRepository.existsById(request.groupId())) {
            throw new IllegalArgumentException("This agent or group does not exist any more. Reload the page.");
        }
        if (request.percentage() && request.value().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("A percentage cannot be more than 100.");
        }
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("The end date is before the start date.");
        }
        String code = request.code().toUpperCase(Locale.ROOT);
        // The same code for a traveller and an agent would be impossible to talk about on the phone.
        if (couponRepository.existsByCode(code) || travellerCoupons.getCoupenByCoupenCode(code).isPresent()) {
            throw new IllegalArgumentException("Another coupon has this code.");
        }
        AgentCouponEntity coupon = new AgentCouponEntity();
        coupon.setCode(code);
        coupon.setAgentId(request.agentId());
        coupon.setGroupId(request.groupId());
        coupon.setService(request.service());
        coupon.setPercentage(request.percentage());
        coupon.setPerPassenger(!request.percentage() && request.perPassenger());
        coupon.setValue(request.value());
        coupon.setMaxDiscount(request.maxDiscount());
        coupon.setMinBookingValue(request.minBookingValue());
        coupon.setStartDate(request.startDate());
        coupon.setEndDate(request.endDate());
        coupon.setTotalLimit(request.totalLimit());
        coupon.setLimitPerAgent(request.limitPerAgent());
        coupon.setCreatedAt(Instant.now());
        try {
            couponRepository.saveAndFlush(coupon);
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Another coupon has this code.");
        }
    }

    /** Stopping a coupon leaves bookings that already reserved it alone. */
    public void setActive(Long id, boolean active) {
        AgentCouponEntity coupon = couponRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("This coupon does not exist."));
        coupon.setActive(active);
        couponRepository.save(coupon);
    }

    boolean belongsTo(AgentCouponEntity coupon, Long agentId) {
        return coupon.getAgentId() != null ? coupon.getAgentId().equals(agentId)
                : groupRepository.findIdsOfAgent(agentId).contains(coupon.getGroupId());
    }

    boolean isUsedUp(AgentCouponEntity coupon, Long agentId) {
        return isUsedUp(coupon, uses(List.of(coupon), agentId).get(coupon.getId()));
    }

    private Map<Long, CouponUse> uses(List<AgentCouponEntity> coupons, Long agentId) {
        if (coupons.isEmpty()) {
            return Map.of();
        }
        enquiryRepository.expire(Instant.now());
        return enquiryRepository.countUses(coupons.stream().map(AgentCouponEntity::getId).toList(), agentId).stream()
                .collect(Collectors.toMap(CouponUse::getCouponId, Function.identity()));
    }

    private static boolean isUsedUp(AgentCouponEntity coupon, CouponUse use) {
        Long left = usesLeft(coupon, use);
        return left != null && left <= 0;
    }

    /** The smaller of what is left in total and what is left for this agent. Null: no limit. */
    private static Long usesLeft(AgentCouponEntity coupon, CouponUse use) {
        Long total = coupon.getTotalLimit() == null ? null : coupon.getTotalLimit() - (use == null ? 0 : use.getTotal());
        Long mine = coupon.getLimitPerAgent() == null ? null : coupon.getLimitPerAgent() - (use == null ? 0 : use.getByAgent());
        return Stream.of(total, mine).filter(left -> left != null).min(Long::compare).map(left -> Math.max(left, 0)).orElse(null);
    }
}
