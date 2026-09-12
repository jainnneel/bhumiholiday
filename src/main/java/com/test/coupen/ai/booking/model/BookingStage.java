package com.test.coupen.ai.booking.model;

/**
 * Where a conversation currently sits in the booking journey.
 *
 * <p>The agent never branches on this in Java. It is returned to the LLM inside every booking
 * tool result, together with {@link NextAction}, so the model can decide what to ask for next
 * from state rather than from keywords.</p>
 *
 * <p>New stages (seat selection, meals, payment) slot in before {@link #READY_TO_FORWARD}
 * without touching the chat service, the webhook or the existing tools.</p>
 */
public enum BookingStage {

    /** Nothing searched yet in this conversation. */
    NEW,

    /** A search ran; offers are on the table and carry selectable flight ids. */
    OFFERS_PRESENTED,

    /** The customer picked a flight id. */
    FLIGHT_SELECTED,

    /** Passenger count is known — either carried from the search or stated by the customer. */
    PASSENGER_COUNT_SET,

    /** At least one, but not all, passenger records are complete. */
    COLLECTING_PASSENGER_DETAILS,

    /** Every passenger has a name and an email; a summary can be produced. */
    PASSENGER_DETAILS_COMPLETE,

    /** Summary has been generated and handed to the customer to forward. */
    READY_TO_FORWARD
}
