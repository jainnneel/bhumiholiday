package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.AgentEnquiryEntity;
import com.test.coupen.agency.model.AgentPriceChangeEntity;
import com.test.coupen.agency.model.EnquiryStatus;
import com.test.coupen.agency.model.ServiceType;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * A booking request as its agent sees it. No cost and no profit in here.
 *
 * @param originalPrice null until our team entered a price
 * @param earlier       prices it had before, oldest first
 * @param pnr           null until we entered one
 * @param ticket        whether there is a file to download
 */
public record AgentEnquiryView(Long id, String number, ServiceType service, EnquiryStatus status, String trip, String details,
                               int passengers, BigDecimal originalPrice, BigDecimal discount, BigDecimal finalPrice,
                               String couponCode, Instant createdAt, Instant expiresAt, List<EarlierPrice> earlier,
                               List<String> passengerNames, String pnr, boolean ticket) {

    public record EarlierPrice(BigDecimal originalPrice, BigDecimal discount, BigDecimal finalPrice, Instant changedAt) {
    }

    public static AgentEnquiryView from(AgentEnquiryEntity e, List<AgentPriceChangeEntity> changes, boolean ticket) {
        boolean discounted = e.getDiscount() != null && e.getDiscount().signum() > 0;
        return new AgentEnquiryView(e.getId(), e.getNumber(), e.getService(), e.getStatus(), e.getTrip(), e.getDetails(),
                e.getPassengers(), e.getOriginalPrice(), e.getDiscount(), e.getFinalPrice(),
                discounted ? e.getCouponCode() : null, e.getCreatedAt(), e.getExpiresAt(),
                changes.stream().map(c -> new EarlierPrice(c.getOriginalPrice(), c.getDiscount(), c.getFinalPrice(),
                        c.getChangedAt())).toList(),
                e.getPassengerNames() == null ? List.of() : e.getPassengerNames().lines().toList(), e.getPnr(), ticket);
    }
}
