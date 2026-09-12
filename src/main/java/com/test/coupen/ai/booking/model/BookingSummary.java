package com.test.coupen.ai.booking.model;

import java.math.BigDecimal;
import java.util.List;

/**
 * The reviewed booking, ready for the model to render as a WhatsApp message.
 *
 * <p>Every monetary field here traces to supplier data captured at search time. {@link #baseFare}
 * and {@link #taxesAndFees} are null together whenever the supplier did not report a base fare;
 * the prompt then instructs the model to show only the total rather than invent a split.</p>
 *
 * @param forwardToNumber number the customer is asked to forward the summary to
 * @param fareCapturedAt  when the quote was taken, so the model can flag that fares are live
 */
public record BookingSummary(
        String status,
        String message,
        String airline,
        String originCity,
        String destinationCity,
        String departureDate,
        String departureTime,
        String arrivalTime,
        String duration,
        Integer stops,
        List<PassengerDetail> passengers,
        String currency,
        BigDecimal baseFare,
        BigDecimal taxesAndFees,
        BigDecimal discount,
        BigDecimal grandTotal,
        String forwardToNumber,
        String fareCapturedAt,
        NextAction nextAction
) {

    public static final String SUCCESS = "SUCCESS";
    public static final String ERROR = "ERROR";
}
