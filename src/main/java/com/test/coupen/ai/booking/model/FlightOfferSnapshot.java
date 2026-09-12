package com.test.coupen.ai.booking.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * A flight exactly as it was quoted to the customer, frozen at search time.
 *
 * <p>Persisted with the booking session so that "101" resolves to the same aircraft, timings and
 * price the customer actually saw, even after further searches in the same chat. Nothing about a
 * selection is ever re-derived from a later search — that is how a customer ends up booking a
 * different flight from the one they picked.</p>
 *
 * <p>{@link #capturedAt} exists because fares are live. A snapshot older than the configured
 * validity window is refused rather than quoted.</p>
 *
 * @param flightId          conversation-scoped id shown to the customer, never reused
 * @param baseFare          supplier base fare for all passengers; null when not reported
 * @param taxesAndFees      derived as total minus base; null when {@code baseFare} is
 * @param totalBeforeCoupon fare before any coupon discount
 * @param grandTotal        amount payable, i.e. after coupon
 * @param pricedForAdults   passenger mix this fare was quoted for — a change invalidates it
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record FlightOfferSnapshot(
        int flightId,
        String airline,
        String airlineCode,
        String originCity,
        String destinationCity,
        String departureDate,
        String departureTime,
        String arrivalTime,
        String duration,
        int stops,
        String seatsLeft,
        BigDecimal baseFare,
        BigDecimal taxesAndFees,
        BigDecimal totalBeforeCoupon,
        BigDecimal grandTotal,
        BigDecimal pricePerAdult,
        int pricedForAdults,
        int pricedForChildren,
        int pricedForInfants,
        Instant capturedAt
) {

    /** Total travellers this fare covers. */
    public int pricedForPassengers() {
        return pricedForAdults + pricedForChildren + pricedForInfants;
    }

    /** Coupon saving, or zero. Never negative. */
    public BigDecimal discount() {
        if (totalBeforeCoupon == null || grandTotal == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal diff = totalBeforeCoupon.subtract(grandTotal);
        return diff.signum() > 0 ? diff : BigDecimal.ZERO;
    }

    /** One-line description for logs and for the model's own reference. */
    public String describe() {
        return airline + " " + originCity + "->" + destinationCity
                + " " + departureDate + " " + departureTime + "-" + arrivalTime;
    }
}
