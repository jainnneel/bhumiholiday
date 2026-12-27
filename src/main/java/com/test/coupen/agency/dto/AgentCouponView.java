package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.AgentCouponEntity;
import com.test.coupen.agency.model.ServiceType;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * An agent coupon for the admin.
 *
 * @param holder   the agency with its email, or the group, that has it
 * @param value    as entered for the admin. For an agent, a percentage is what they really get, after the limit in the settings
 * @param uses     bookings that count towards the total limit, reserved ones included
 * @param usesLeft for the agent who asks: how many bookings they can still make with it; null for no limit
 */
public record AgentCouponView(Long id, String code, Long agentId, Long groupId, String holder, ServiceType service,
                              boolean percentage, boolean perPassenger, BigDecimal value, BigDecimal maxDiscount,
                              BigDecimal minBookingValue, LocalDate startDate, LocalDate endDate, Integer totalLimit,
                              Integer limitPerAgent, boolean active, Long uses, Long usesLeft) {

    public static AgentCouponView forAdmin(AgentCouponEntity c, String holder, long uses) {
        return new AgentCouponView(c.getId(), c.getCode(), c.getAgentId(), c.getGroupId(), holder, c.getService(),
                c.isPercentage(), c.isPerPassenger(), c.getValue(), c.getMaxDiscount(), c.getMinBookingValue(),
                c.getStartDate(), c.getEndDate(), c.getTotalLimit(), c.getLimitPerAgent(), c.isActive(), uses, null);
    }

    /** Leaves out what other agents did with a shared coupon. */
    public static AgentCouponView forAgent(AgentCouponEntity c, Long usesLeft, BigDecimal maxPercent) {
        BigDecimal value = c.isPercentage() ? c.getValue().min(maxPercent) : c.getValue();
        return new AgentCouponView(c.getId(), c.getCode(), null, null, null, c.getService(), c.isPercentage(),
                c.isPerPassenger(), value, c.getMaxDiscount(), c.getMinBookingValue(), c.getStartDate(),
                c.getEndDate(), null, null, true, null, usesLeft);
    }
}
