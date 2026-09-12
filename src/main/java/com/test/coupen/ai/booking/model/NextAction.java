package com.test.coupen.ai.booking.model;

/**
 * The single next thing the agent should do, computed from booking state.
 *
 * <p>Every booking tool returns one of these. It is what replaces keyword routing: the model
 * reads the action and responds accordingly, so the flow cannot skip a step, repeat a step, or
 * restart itself.</p>
 */
public enum NextAction {

    /** No usable offers — run {@code searchFlights}. */
    SEARCH_FLIGHTS,

    /** Offers are live; ask the customer for a flight id. */
    ASK_FLIGHT_SELECTION,

    /** Ask how many passengers will travel. */
    ASK_PASSENGER_COUNT,

    /** Ask for the name and email of the passengers still missing. */
    ASK_PASSENGER_DETAILS,

    /** All details present — call {@code getBookingSummary}. */
    GENERATE_SUMMARY,

    /** Summary produced; ask the customer to review and forward it. */
    ASK_CUSTOMER_TO_FORWARD,

    /**
     * The stated passenger count no longer matches what the selected fare was priced for.
     * The fare would be wrong, so a fresh {@code searchFlights} is required before continuing.
     */
    RESEARCH_FOR_NEW_PASSENGER_COUNT
}
