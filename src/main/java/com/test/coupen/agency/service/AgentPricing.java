package com.test.coupen.agency.service;

import com.test.coupen.agency.model.AgentCouponEntity;
import com.test.coupen.agency.model.ServiceType;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;

/** Works out agent prices. Only arithmetic, no database. All amounts are rupees for the whole booking. */
public final class AgentPricing {

    /** A coupon the agent holds today, and whether its limits are used up. */
    public record Option(AgentCouponEntity coupon, boolean usedUp) {
    }

    /**
     * @param infantFare part of the total that gets no discount
     * @param passengers adults and children
     */
    public record Booking(BigDecimal total, BigDecimal infantFare, int passengers) {

        BigDecimal discountable() {
            return total.subtract(infantFare).max(BigDecimal.ZERO);
        }
    }

    /**
     * @param coupon null when no coupon applies
     * @param reason why not, in words for the agent; null when a coupon applies
     */
    public record Price(BigDecimal original, BigDecimal discount, BigDecimal agentPrice, AgentCouponEntity coupon, String reason) {
    }

    private AgentPricing() {
    }

    /**
     * The price with the coupon that saves the most rupees. When two save the same, the one that
     * ends first. One coupon per booking.
     *
     * @param maxPercent the most a discount may take off for this service, whatever the coupon says
     */
    public static Price best(List<Option> held, ServiceType service, Booking booking, BigDecimal maxPercent) {
        List<Option> options = held.stream().filter(option -> option.coupon().getService() == service).toList();
        return options.stream()
                .filter(option -> !option.usedUp())
                .map(option -> with(option.coupon(), booking, maxPercent))
                .filter(price -> price.coupon() != null)
                .min(Comparator.comparing(Price::discount, Comparator.reverseOrder())
                        .thenComparing(price -> price.coupon().getEndDate())
                        .thenComparing(price -> price.coupon().getId()))
                .orElseGet(() -> none(booking, whyNone(options, service, booking, maxPercent)));
    }

    /** The price with this coupon, or without a discount when the booking does not qualify for it. */
    public static Price with(AgentCouponEntity coupon, Booking booking, BigDecimal maxPercent) {
        if (coupon.getMinBookingValue() != null && booking.total().compareTo(coupon.getMinBookingValue()) < 0) {
            return none(booking, belowMinimum(coupon.getMinBookingValue()));
        }
        BigDecimal base = booking.discountable();
        BigDecimal discount = coupon.isPercentage() ? percentOf(base, coupon.getValue())
                : coupon.isPerPassenger() ? coupon.getValue().multiply(BigDecimal.valueOf(booking.passengers()))
                : coupon.getValue();
        if (coupon.getMaxDiscount() != null) {
            discount = discount.min(coupon.getMaxDiscount());
        }
        // Whole rupees, rounded down: a cap must never be passed, not even by a rounded rupee.
        discount = discount.min(percentOf(base, maxPercent)).min(base).setScale(0, RoundingMode.DOWN);
        return discount.signum() <= 0
                ? none(booking, "No discount applies to this booking.")
                : new Price(booking.total(), discount, booking.total().subtract(discount), coupon, null);
    }

    private static Price none(Booking booking, String reason) {
        return new Price(booking.total(), BigDecimal.ZERO, booking.total(), null, reason);
    }

    private static String whyNone(List<Option> options, ServiceType service, Booking booking, BigDecimal maxPercent) {
        if (options.isEmpty()) {
            return "You have no active coupon for " + switch (service) {
                case FLIGHT -> "flights.";
                case HOTEL -> "hotels.";
                case PACKAGE -> "packages.";
            };
        }
        List<AgentCouponEntity> left = options.stream().filter(option -> !option.usedUp()).map(Option::coupon).toList();
        if (left.isEmpty()) {
            return "Your coupon has reached its limit.";
        }
        return left.stream().map(coupon -> with(coupon, booking, maxPercent).reason()).findFirst().orElseThrow();
    }

    private static String belowMinimum(BigDecimal minimum) {
        return "Your coupon needs a booking of Rs. " + minimum.stripTrailingZeros().toPlainString() + " or more.";
    }

    private static BigDecimal percentOf(BigDecimal amount, BigDecimal percent) {
        return amount.multiply(percent).divide(BigDecimal.valueOf(100), 2, RoundingMode.DOWN);
    }
}
