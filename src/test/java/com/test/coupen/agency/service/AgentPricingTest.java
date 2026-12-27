package com.test.coupen.agency.service;

import com.test.coupen.agency.model.AgentCouponEntity;
import com.test.coupen.agency.model.ServiceType;
import com.test.coupen.agency.service.AgentPricing.Booking;
import com.test.coupen.agency.service.AgentPricing.Option;
import com.test.coupen.agency.service.AgentPricing.Price;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AgentPricingTest {

    private static final BigDecimal MAX = new BigDecimal("50");

    private long nextId = 1;

    private AgentCouponEntity coupon(boolean percentage, boolean perPassenger, String value) {
        AgentCouponEntity coupon = new AgentCouponEntity();
        coupon.setId(nextId++);
        coupon.setCode("C" + coupon.getId());
        coupon.setService(ServiceType.FLIGHT);
        coupon.setPercentage(percentage);
        coupon.setPerPassenger(perPassenger);
        coupon.setValue(new BigDecimal(value));
        coupon.setStartDate(LocalDate.of(2027, 1, 1));
        coupon.setEndDate(LocalDate.of(2027, 1, 31));
        return coupon;
    }

    private static Booking booking(String total, int passengers) {
        return new Booking(new BigDecimal(total), BigDecimal.ZERO, passengers);
    }

    private static void assertDiscount(String expected, Price price) {
        assertEquals(0, new BigDecimal(expected).compareTo(price.discount()), "discount " + price.discount());
        assertEquals(0, price.original().subtract(price.discount()).compareTo(price.agentPrice()));
    }

    @Test
    void with_eachKindOfDiscount() {
        assertDiscount("300", AgentPricing.with(coupon(true, false, "3"), booking("10000", 2), MAX));
        assertDiscount("250", AgentPricing.with(coupon(false, false, "250"), booking("10000", 2), MAX));
        assertDiscount("500", AgentPricing.with(coupon(false, true, "250"), booking("10000", 2), MAX));
    }

    @Test
    @DisplayName("rounds down to whole rupees, so no cap is ever passed")
    void with_roundsDown() {
        assertDiscount("199", AgentPricing.with(coupon(true, false, "3"), booking("6666", 1), MAX));
    }

    @Test
    void with_theSmallestCapWins() {
        AgentCouponEntity coupon = coupon(true, false, "20");
        coupon.setMaxDiscount(new BigDecimal("700"));
        assertDiscount("700", AgentPricing.with(coupon, booking("10000", 1), MAX));
        assertDiscount("500", AgentPricing.with(coupon, booking("10000", 1), new BigDecimal("5")));
    }

    @Test
    @DisplayName("a service maximum of 0 switches discounts off")
    void with_zeroMaximum() {
        Price price = AgentPricing.with(coupon(false, false, "250"), booking("10000", 1), BigDecimal.ZERO);
        assertDiscount("0", price);
        assertNull(price.coupon());
    }

    @Test
    @DisplayName("infants get no discount, and the price never drops below their fare or below zero")
    void with_infantsAndFloor() {
        Booking withInfant = new Booking(new BigDecimal("11500"), new BigDecimal("1500"), 2);
        assertDiscount("300", AgentPricing.with(coupon(true, false, "3"), withInfant, MAX));
        assertDiscount("10000", AgentPricing.with(coupon(false, false, "99999"), withInfant, new BigDecimal("100")));
    }

    @Test
    void with_belowTheMinimumBooking_saysSo() {
        AgentCouponEntity coupon = coupon(true, false, "3");
        coupon.setMinBookingValue(new BigDecimal("10000.00"));
        assertDiscount("300", AgentPricing.with(coupon, booking("10000", 1), MAX));
        Price below = AgentPricing.with(coupon, booking("9999", 1), MAX);
        assertDiscount("0", below);
        assertTrue(below.reason().contains("Rs. 10000 or more"), below.reason());
    }

    @Test
    void best_theMostRupees_thenTheOneThatEndsFirst() {
        AgentCouponEntity small = coupon(true, false, "2");
        AgentCouponEntity late = coupon(false, false, "300");
        AgentCouponEntity early = coupon(true, false, "3");
        early.setEndDate(LocalDate.of(2027, 1, 10));
        List<Option> held = List.of(new Option(small, false), new Option(late, false), new Option(early, false));

        assertEquals(early, AgentPricing.best(held, ServiceType.FLIGHT, booking("10000", 1), MAX).coupon());
        assertEquals(late, AgentPricing.best(held, ServiceType.FLIGHT, booking("9000", 1), MAX).coupon());
    }

    @Test
    void best_withoutACoupon_givesTheReason() {
        AgentCouponEntity coupon = coupon(true, false, "3");
        Booking booking = booking("10000", 1);

        assertEquals("You have no active coupon for flights.", AgentPricing.best(List.of(), ServiceType.FLIGHT, booking, MAX).reason());
        assertEquals("You have no active coupon for hotels.", AgentPricing.best(List.of(new Option(coupon, false)), ServiceType.HOTEL, booking, MAX).reason());
        Price usedUp = AgentPricing.best(List.of(new Option(coupon, true)), ServiceType.FLIGHT, booking, MAX);
        assertEquals("Your coupon has reached its limit.", usedUp.reason());
        assertDiscount("0", usedUp);
    }

    @Test
    @DisplayName("the end date is included, a stopped coupon never works")
    void worksOn() {
        AgentCouponEntity coupon = coupon(true, false, "3");
        assertTrue(coupon.worksOn(LocalDate.of(2027, 1, 1)));
        assertTrue(coupon.worksOn(LocalDate.of(2027, 1, 31)));
        assertFalse(coupon.worksOn(LocalDate.of(2026, 12, 31)));
        assertFalse(coupon.worksOn(LocalDate.of(2027, 2, 1)));
        coupon.setActive(false);
        assertFalse(coupon.worksOn(LocalDate.of(2027, 1, 15)));
    }
}
