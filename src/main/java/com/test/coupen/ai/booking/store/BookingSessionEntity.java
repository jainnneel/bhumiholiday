package com.test.coupen.ai.booking.store;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Data;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Booking state for one conversation.
 *
 * <p>The mutable body is a JSON document rather than a wide set of columns: the booking journey
 * is expected to grow (seat, meal, payment), and each addition would otherwise be a schema
 * migration coordinated across client environments. The columns that are promoted out of the
 * JSON are the ones worth querying and auditing without parsing.</p>
 *
 * <p>{@code @Version} guards the read-modify-write cycle. Two messages from the same customer can
 * land on different worker threads, and a lost update here means a passenger silently
 * disappearing from a booking.</p>
 */
@Entity
@Table(name = "whatsapp_booking_session")
@Data
public class BookingSessionEntity {

    /** Conversation id, e.g. {@code whatsapp:919876543210}. */
    @Id
    @Column(name = "conversation_id", length = 64, nullable = false)
    private String conversationId;

    /** Promoted from the JSON for support queries and dashboards. */
    @Column(name = "stage", length = 40, nullable = false)
    private String stage;

    @Column(name = "selected_flight_id")
    private Integer selectedFlightId;

    @Column(name = "passenger_count")
    private Integer passengerCount;

    /** Serialised {@link com.test.coupen.ai.booking.model.BookingSession}. */
    @Column(name = "state", columnDefinition = "TEXT", nullable = false)
    private String state;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Version
    @Column(name = "version")
    private Long version;
}
