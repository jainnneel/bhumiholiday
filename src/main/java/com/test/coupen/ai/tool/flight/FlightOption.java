package com.test.coupen.ai.tool.flight;

import java.math.BigDecimal;

/**
 * A single flight option, flattened and trimmed for LLM consumption.
 *
 * <p>Deliberately narrower than {@link com.test.coupen.service.ResponseDto}: internal keys
 * (fare keys, sector keys) are never exposed to the model, and money is carried as
 * {@link BigDecimal} so no precision is lost between the pricing engine and the reply.</p>
 *
 * @param flightId          conversation-scoped id the customer quotes to select this flight
 * @param airline           display name, e.g. {@code IndiGo}
 * @param airlineCode       carrier code(s) as reported by the supplier
 * @param departureTime     local departure time, {@code HH:mm}
 * @param arrivalTime       local arrival time, {@code HH:mm}
 * @param duration          human readable duration, includes the stop wording
 * @param stops             0 for non-stop
 * @param totalPrice        total fare for all passengers, before coupon
 * @param totalPayablePrice total fare after coupon; equals {@code totalPrice} when no coupon applied
 * @param pricePerAdult     per-adult fare before coupon
 * @param seatsLeft         supplier seat-availability hint, may be null
 */
public record FlightOption(
        int flightId,
        String airline,
        String airlineCode,
        String departureTime,
        String arrivalTime,
        String duration,
        int stops,
        BigDecimal totalPrice,
        BigDecimal totalPayablePrice,
        BigDecimal pricePerAdult,
        String seatsLeft
) {
}
