package com.test.coupen.ai.booking.store;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.booking.model.BookingSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

/**
 * JPA-backed {@link BookingSessionStore}.
 *
 * <p>Deliberately does not swallow deserialisation failures silently: a state document this
 * application cannot read means the customer's selection is gone, and continuing as if the
 * session were merely new would quietly restart their booking. The row is dropped and the
 * failure logged loudly so the flow restarts visibly rather than half-remembering.</p>
 */
@Component
public class JpaBookingSessionStore implements BookingSessionStore {

    private static final Logger log = LoggerFactory.getLogger(JpaBookingSessionStore.class);

    private final BookingSessionJpaRepository repository;
    private final ObjectMapper objectMapper;

    public JpaBookingSessionStore(BookingSessionJpaRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<BookingSession> find(String conversationId) {
        return repository.findById(conversationId).flatMap(this::deserialise);
    }

    @Override
    @Transactional
    public void save(BookingSession session) {
        session.setUpdatedAt(Instant.now());

        BookingSessionEntity entity = repository.findById(session.getConversationId())
                .orElseGet(() -> {
                    BookingSessionEntity fresh = new BookingSessionEntity();
                    fresh.setConversationId(session.getConversationId());
                    return fresh;
                });

        entity.setStage(session.getStage().name());
        entity.setSelectedFlightId(session.getSelectedFlightId());
        entity.setPassengerCount(session.getPassengerCount());
        try {
            entity.setState(objectMapper.writeValueAsString(session));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialise booking session", ex);
        }
        repository.save(entity);
    }

    @Override
    @Transactional
    public void delete(String conversationId) {
        repository.deleteById(conversationId);
    }

    private Optional<BookingSession> deserialise(BookingSessionEntity entity) {
        try {
            BookingSession session = objectMapper.readValue(entity.getState(), BookingSession.class);
            session.setConversationId(entity.getConversationId());
            return Optional.of(session);
        } catch (Exception ex) {
            // Treated as "no session": the customer is asked again rather than served a
            // half-read booking. The row is overwritten by the next save.
            log.error("Corrupt booking session state | conversationId={} — treating the "
                    + "conversation as having no booking in progress.",
                    entity.getConversationId(), ex);
            return Optional.empty();
        }
    }
}
