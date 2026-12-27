package com.test.coupen.agency.dto;

import com.test.coupen.service.ResponseDto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** @param expiresAt until when a request can be sent for one of these fares */
public record AgentSearchResult(Instant expiresAt, List<Fare> fares) {

    /**
     * @param ref        names this fare in a booking request
     * @param flight     the same data the public search returns, at the normal price
     * @param price      normal price of the whole booking in rupees
     * @param couponCode null when no coupon applies; then {@code reason} says why
     */
    public record Fare(String ref, ResponseDto flight, BigDecimal price, BigDecimal discount, BigDecimal agentPrice,
                       String couponCode, String reason) {
    }
}
