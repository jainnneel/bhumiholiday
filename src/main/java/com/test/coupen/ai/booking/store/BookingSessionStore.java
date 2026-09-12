package com.test.coupen.ai.booking.store;

import com.test.coupen.ai.booking.model.BookingSession;

import java.util.Optional;

/**
 * Persistence port for booking state.
 *
 * <p>Kept as an interface so a client environment without a relational store — or a future move
 * to Redis with a TTL — is a new adapter rather than a change to the booking service.</p>
 */
public interface BookingSessionStore {

    Optional<BookingSession> find(String conversationId);

    /** Creates or replaces the stored state for this conversation. */
    void save(BookingSession session);

    void delete(String conversationId);
}
