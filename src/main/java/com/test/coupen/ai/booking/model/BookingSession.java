package com.test.coupen.ai.booking.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Everything the agent has learned about one customer's in-progress booking.
 *
 * <p>Lives alongside — not inside — chat memory. Chat memory is a lossy sliding window of
 * conversation text; a selected flight and a passenger list must survive that window falling
 * off, must survive a restart, and must not be re-derived by the model from old text. So the
 * facts live here, keyed by the same conversation id, and are re-stated to the model in every
 * tool result.</p>
 *
 * <p>Serialised to JSON as a whole. Adding seat, meal or payment state later means adding
 * fields here — no schema migration, no changes to the tools that already exist.</p>
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class BookingSession {

    /** Flight ids start here so they read as identifiers rather than list positions. */
    public static final int FIRST_FLIGHT_ID = 101;

    private String conversationId;
    private BookingStage stage = BookingStage.NEW;

    /** Offers quoted in this conversation, newest search last. Bounded by the service. */
    private List<FlightOfferSnapshot> offers = new ArrayList<>();

    /** Monotonic within a conversation, so an id is never silently reassigned. */
    private int nextFlightId = FIRST_FLIGHT_ID;

    private Integer selectedFlightId;
    private Integer passengerCount;
    private List<PassengerDetail> passengers = new ArrayList<>();

    /** Set when the stated passenger count no longer matches the selected fare. */
    private boolean repricingRequired;

    private Instant lastSearchAt;
    private Instant updatedAt;

    public BookingSession() {
    }

    public BookingSession(String conversationId) {
        this.conversationId = conversationId;
    }

    // ── Derived state ─────────────────────────────────────────────────────────────────

    @JsonIgnore
    public Optional<FlightOfferSnapshot> selectedOffer() {
        if (selectedFlightId == null) {
            return Optional.empty();
        }
        return findOffer(selectedFlightId);
    }

    @JsonIgnore
    public Optional<FlightOfferSnapshot> findOffer(int flightId) {
        return offers.stream().filter(o -> o.flightId() == flightId).findFirst();
    }

    /** Offers from the most recent search only — what the customer is currently looking at. */
    @JsonIgnore
    public List<FlightOfferSnapshot> latestOffers() {
        if (offers.isEmpty()) {
            return List.of();
        }
        Instant newest = offers.stream()
                .map(FlightOfferSnapshot::capturedAt)
                .max(Comparator.naturalOrder())
                .orElseThrow();
        return offers.stream().filter(o -> newest.equals(o.capturedAt())).toList();
    }

    @JsonIgnore
    public List<PassengerDetail> incompletePassengers() {
        return passengers.stream().filter(p -> !p.isComplete()).toList();
    }

    @JsonIgnore
    public boolean allPassengerDetailsCollected() {
        return passengerCount != null
                && passengers.size() == passengerCount
                && passengers.stream().allMatch(PassengerDetail::isComplete);
    }

    /**
     * Ensures there is exactly one passenger slot per traveller, preserving any details already
     * captured. Shrinking drops the trailing slots, which is what a customer means when they
     * correct "3 passengers" down to "2".
     */
    public void resizePassengers(int count) {
        List<PassengerDetail> resized = new ArrayList<>(count);
        for (int position = 1; position <= count; position++) {
            resized.add(passengerAt(position).orElse(new PassengerDetail(position, null, null)));
        }
        this.passengers = resized;
    }

    @JsonIgnore
    public Optional<PassengerDetail> passengerAt(int position) {
        return passengers.stream().filter(p -> p.position() == position).findFirst();
    }

    public void upsertPassenger(PassengerDetail update) {
        for (int i = 0; i < passengers.size(); i++) {
            if (passengers.get(i).position() == update.position()) {
                passengers.set(i, passengers.get(i).mergedWith(update));
                return;
            }
        }
        passengers.add(update);
        passengers.sort(Comparator.comparingInt(PassengerDetail::position));
    }

    public int assignNextFlightId() {
        return nextFlightId++;
    }

    // ── Accessors ─────────────────────────────────────────────────────────────────────

    public String getConversationId() {
        return conversationId;
    }

    public void setConversationId(String conversationId) {
        this.conversationId = conversationId;
    }

    public BookingStage getStage() {
        return stage;
    }

    public void setStage(BookingStage stage) {
        this.stage = stage;
    }

    public List<FlightOfferSnapshot> getOffers() {
        return offers;
    }

    public void setOffers(List<FlightOfferSnapshot> offers) {
        this.offers = offers == null ? new ArrayList<>() : new ArrayList<>(offers);
    }

    public int getNextFlightId() {
        return nextFlightId;
    }

    public void setNextFlightId(int nextFlightId) {
        this.nextFlightId = nextFlightId;
    }

    public Integer getSelectedFlightId() {
        return selectedFlightId;
    }

    public void setSelectedFlightId(Integer selectedFlightId) {
        this.selectedFlightId = selectedFlightId;
    }

    public Integer getPassengerCount() {
        return passengerCount;
    }

    public void setPassengerCount(Integer passengerCount) {
        this.passengerCount = passengerCount;
    }

    public List<PassengerDetail> getPassengers() {
        return passengers;
    }

    public void setPassengers(List<PassengerDetail> passengers) {
        this.passengers = passengers == null ? new ArrayList<>() : new ArrayList<>(passengers);
    }

    public boolean isRepricingRequired() {
        return repricingRequired;
    }

    public void setRepricingRequired(boolean repricingRequired) {
        this.repricingRequired = repricingRequired;
    }

    public Instant getLastSearchAt() {
        return lastSearchAt;
    }

    public void setLastSearchAt(Instant lastSearchAt) {
        this.lastSearchAt = lastSearchAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
