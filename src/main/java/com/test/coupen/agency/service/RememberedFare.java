package com.test.coupen.agency.service;

import java.math.BigDecimal;

/** One fare as an agent saw it. Stored as JSON inside AgentSearchEntity. Rupees for the whole booking. */
public record RememberedFare(String trip, String details, int passengers, BigDecimal originalPrice, BigDecimal infantFare,
                             BigDecimal discount, BigDecimal finalPrice, Long couponId, String couponCode) {
}
