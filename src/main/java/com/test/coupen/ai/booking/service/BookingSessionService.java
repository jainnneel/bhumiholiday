package com.test.coupen.ai.booking.service;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.BookingSummary;
import com.test.coupen.ai.booking.model.FlightOfferSnapshot;
import com.test.coupen.ai.booking.model.PassengerDetail;

import java.util.List;

/**
 * All state transitions of the booking journey, in one place.
 *
 * <p>The tools are thin adapters over this; the rules live here so they can be unit tested
 * without a model in the loop, and so a second channel would get identical behaviour.</p>
 */
public interface BookingSessionService {

    /**
     * Stores the offers just quoted and stamps each with a conversation-scoped flight id.
     *
     * @param passengerCountStated whether the customer actually said how many people are
     *                             travelling, as opposed to the search defaulting to one adult.
     *                             Drives whether the agent asks for a count later.
     * @return the same offers, in order, now carrying their assigned ids
     */
    List<FlightOfferSnapshot> recordOffers(String conversationId,
                                           List<FlightOfferSnapshot> offers,
                                           boolean passengerCountStated);

    BookingStateView selectFlight(String conversationId, int flightId);

    BookingStateView setPassengerCount(String conversationId, int passengerCount);

    BookingStateView savePassengerDetails(String conversationId, List<PassengerDetail> passengers);

    BookingSummary buildSummary(String conversationId);

    /** Current state without changing anything — lets the model re-orient after a gap. */
    BookingStateView currentState(String conversationId);
}
