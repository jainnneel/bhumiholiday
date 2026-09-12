package com.test.coupen.ai.booking.model;

import java.util.List;

/**
 * What every booking tool hands back to the LLM.
 *
 * <p>This is the mechanism that removes keyword routing. Rather than the model inferring where
 * the conversation is from the transcript — which fails the moment the chat-memory window slides
 * — each tool restates the authoritative state and names the single {@link NextAction}. The
 * model can then only move the booking forward.</p>
 *
 * @param status              {@code SUCCESS} or {@code ERROR}
 * @param message             customer-safe explanation; the prompt relays it on error
 * @param stage               where the booking now sits
 * @param nextAction          the one thing to do next
 * @param selectedFlightId    the customer's chosen flight id, once picked
 * @param selectedFlight      one-line description of that flight, so the model never mis-states it
 * @param passengerCount      travellers, once known
 * @param passengersCollected how many passenger records are complete
 * @param outstandingDetails  e.g. {@code ["Passenger 2: full name and email"]}
 */
public record BookingStateView(
        String status,
        String message,
        BookingStage stage,
        NextAction nextAction,
        Integer selectedFlightId,
        String selectedFlight,
        Integer passengerCount,
        Integer passengersCollected,
        List<String> outstandingDetails
) {

    public static final String SUCCESS = "SUCCESS";
    public static final String ERROR = "ERROR";

    public static BookingStateView error(String message, BookingStage stage, NextAction nextAction) {
        return new BookingStateView(ERROR, message, stage, nextAction,
                null, null, null, null, List.of());
    }
}
