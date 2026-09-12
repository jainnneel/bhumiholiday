package com.test.coupen.ai.booking;

import com.test.coupen.ai.booking.model.BookingSession;
import com.test.coupen.ai.booking.model.BookingStage;
import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.BookingSummary;
import com.test.coupen.ai.booking.model.FlightOfferSnapshot;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.model.PassengerDetail;
import com.test.coupen.ai.booking.service.DefaultBookingSessionService;
import com.test.coupen.ai.booking.store.BookingSessionStore;
import com.test.coupen.ai.config.TravelAgentProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The booking state machine, exercised the way the conversation actually drives it.
 *
 * <p>Uses an in-memory store rather than mocks so that persistence round-tripping is part of what
 * is under test — the whole point of the session is that state survives between turns.</p>
 */
class BookingFlowTest {

    private static final String CONVERSATION = "whatsapp:919876543210";

    private InMemoryStore store;
    private TravelAgentProperties properties;
    private DefaultBookingSessionService service;

    @BeforeEach
    void setUp() {
        store = new InMemoryStore();
        properties = new TravelAgentProperties();
        service = new DefaultBookingSessionService(store, properties);
    }

    // ── Step 1: search results become selectable ──────────────────────────────────────

    @Test
    void offersAreStampedWithSequentialIdsStartingAt101() {
        List<FlightOfferSnapshot> assigned = recordTwoOffers(1);

        assertEquals(101, assigned.get(0).flightId());
        assertEquals(102, assigned.get(1).flightId());
        assertEquals(NextAction.ASK_FLIGHT_SELECTION, service.currentState(CONVERSATION).nextAction());
    }

    @Test
    void aSecondSearchNeverReusesIdsFromTheFirst() {
        recordTwoOffers(1);
        List<FlightOfferSnapshot> second = service.recordOffers(CONVERSATION, List.of(offer("Vistara")), false);

        assertEquals(103, second.get(0).flightId());
        // The customer can still say "101" and get the flight they were originally shown.
        assertEquals("IndiGo", service.selectFlight(CONVERSATION, 101).selectedFlight().split(" ")[0]);
    }

    // ── Step 2: selection ─────────────────────────────────────────────────────────────

    @Test
    void selectingAFlightStoresItAndSurvivesTheNextTurn() {
        recordTwoOffers(1);

        BookingStateView afterSelect = service.selectFlight(CONVERSATION, 102);
        assertEquals(BookingStateView.SUCCESS, afterSelect.status());
        assertEquals(102, afterSelect.selectedFlightId());

        // A completely separate call, i.e. the next inbound message, still sees the selection.
        assertEquals(102, service.currentState(CONVERSATION).selectedFlightId());
    }

    @Test
    void anUnknownFlightIdIsRejectedAndTheValidIdsAreOffered() {
        recordTwoOffers(1);

        BookingStateView result = service.selectFlight(CONVERSATION, 999);

        assertEquals(BookingStateView.ERROR, result.status());
        assertTrue(result.message().contains("101"));
        assertTrue(result.message().contains("102"));
        assertNull(service.currentState(CONVERSATION).selectedFlightId());
    }

    @Test
    void aStaleQuoteCannotBeSelected() {
        properties.getBooking().setOfferValidityMinutes(30);
        seedSession(session -> {
            session.setOffers(List.of(offerWithId(101, "IndiGo", 1,
                    Instant.now().minus(2, ChronoUnit.HOURS))));
            session.setNextFlightId(102);
            session.setStage(BookingStage.OFFERS_PRESENTED);
        });

        BookingStateView result = service.selectFlight(CONVERSATION, 101);

        assertEquals(BookingStateView.ERROR, result.status());
        assertEquals(NextAction.SEARCH_FLIGHTS, result.nextAction());
    }

    // ── Step 3: passenger count carried from the search ───────────────────────────────

    @Test
    void passengerCountStatedDuringSearchIsNotAskedForAgain() {
        service.recordOffers(CONVERSATION, List.of(offerFor(2)), true);

        BookingStateView afterSelect = service.selectFlight(CONVERSATION, 101);

        assertEquals(2, afterSelect.passengerCount());
        assertEquals(NextAction.ASK_PASSENGER_DETAILS, afterSelect.nextAction());
    }

    @Test
    void aDefaultedSingleAdultStillTriggersTheQuestion() {
        // The customer never said how many people — the search merely defaulted to one adult.
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);

        BookingStateView afterSelect = service.selectFlight(CONVERSATION, 101);

        assertNull(afterSelect.passengerCount());
        assertEquals(NextAction.ASK_PASSENGER_COUNT, afterSelect.nextAction());
    }

    // ── Step 4: passenger count ───────────────────────────────────────────────────────

    @Test
    void settingAMatchingPassengerCountMovesOnToDetails() {
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);
        service.selectFlight(CONVERSATION, 101);

        BookingStateView result = service.setPassengerCount(CONVERSATION, 1);

        assertEquals(NextAction.ASK_PASSENGER_DETAILS, result.nextAction());
        assertEquals(List.of("Passenger 1: full name and email"), result.outstandingDetails());
    }

    @Test
    void aPassengerCountTheFareWasNotPricedForForcesARequote() {
        // Fare covers 1 traveller; customer now says 2. Scaling it would be a fabricated price.
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);
        service.selectFlight(CONVERSATION, 101);

        BookingStateView result = service.setPassengerCount(CONVERSATION, 2);

        assertEquals(NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT, result.nextAction());
        assertTrue(result.message().contains("searchFlights"));

        // And the summary stays blocked until a fresh quote arrives.
        BookingSummary summary = service.buildSummary(CONVERSATION);
        assertEquals(BookingSummary.ERROR, summary.status());
        assertEquals(NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT, summary.nextAction());
    }

    @Test
    void passengerCountIsBounded() {
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);
        service.selectFlight(CONVERSATION, 101);

        assertEquals(BookingStateView.ERROR, service.setPassengerCount(CONVERSATION, 0).status());
        assertEquals(BookingStateView.ERROR, service.setPassengerCount(CONVERSATION, 50).status());
    }

    @Test
    void passengerCountBeforeAFlightIsSelectedIsRefused() {
        recordTwoOffers(1);

        BookingStateView result = service.setPassengerCount(CONVERSATION, 2);

        assertEquals(BookingStateView.ERROR, result.status());
        assertEquals(NextAction.ASK_FLIGHT_SELECTION, result.nextAction());
    }

    // ── Steps 5 & 6: passenger details ────────────────────────────────────────────────

    @Test
    void detailsCanArriveAcrossSeveralMessagesAndAreMerged() {
        twoPassengerBookingReadyForDetails();

        BookingStateView first = service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(1, "Neel Jain", "neel@gmail.com")));
        assertEquals(1, first.passengersCollected());
        // The email is the booking's, not passenger 1's, so only the name is still outstanding.
        assertEquals(List.of("Passenger 2: full name"), first.outstandingDetails());
        assertEquals(NextAction.ASK_PASSENGER_DETAILS, first.nextAction());

        BookingStateView second = service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(2, "Rahul Sharma", null)));
        assertEquals(2, second.passengersCollected());
        assertEquals(NextAction.GENERATE_SUMMARY, second.nextAction());
    }

    @Test
    void oneContactEmailCoversEveryPassenger() {
        // A customer gives all the names first and the email afterwards. The email arrives
        // attached to whichever passenger the model happened to echo, and must still complete
        // the booking rather than leaving the others short an address.
        twoPassengerBookingReadyForDetails();
        service.savePassengerDetails(CONVERSATION, List.of(
                new PassengerDetail(1, "Neel Jain", null),
                new PassengerDetail(2, "Rahul Sharma", null)));

        assertEquals(NextAction.ASK_PASSENGER_DETAILS,
                service.currentState(CONVERSATION).nextAction());

        service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(1, null, "neel@gmail.com")));

        BookingSummary summary = service.buildSummary(CONVERSATION);
        assertEquals(BookingSummary.SUCCESS, summary.status());
        assertEquals("neel@gmail.com", summary.passengers().get(0).email());
        assertEquals("neel@gmail.com", summary.passengers().get(1).email());
        assertEquals("Rahul Sharma", summary.passengers().get(1).fullName());
    }

    @Test
    void aPartialRecordFillsOnlyWhatWasSuppliedAndKeepsTheRest() {
        twoPassengerBookingReadyForDetails();
        service.savePassengerDetails(CONVERSATION, List.of(new PassengerDetail(1, "Neel Jain", null)));

        BookingStateView state = service.currentState(CONVERSATION);
        assertEquals(List.of("Passenger 1: email", "Passenger 2: full name and email"),
                state.outstandingDetails());

        // Supplying just the email must not wipe the name captured a message earlier.
        service.savePassengerDetails(CONVERSATION, List.of(new PassengerDetail(1, null, "neel@gmail.com")));
        assertEquals(List.of("Passenger 2: full name"),
                service.currentState(CONVERSATION).outstandingDetails());
    }

    @Test
    void anInvalidEmailIsRejectedByNameAndTheSlotStaysOpen() {
        twoPassengerBookingReadyForDetails();

        BookingStateView result = service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(1, "Neel Jain", "neel-at-gmail")));

        assertTrue(result.message().contains("neel-at-gmail"));
        assertEquals(0, result.passengersCollected());
        assertEquals(List.of("Passenger 1: email", "Passenger 2: full name and email"),
                result.outstandingDetails());
    }

    @Test
    void aPassengerOutsideTheBookingIsRejected() {
        twoPassengerBookingReadyForDetails();

        BookingStateView result = service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(3, "Extra Person", "extra@gmail.com")));

        assertTrue(result.message().contains("Passenger 3"));
        assertEquals(0, result.passengersCollected());
    }

    @Test
    void detailsBeforeAPassengerCountIsKnownAreRefused() {
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);
        service.selectFlight(CONVERSATION, 101);

        BookingStateView result = service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(1, "Neel Jain", "neel@gmail.com")));

        assertEquals(BookingStateView.ERROR, result.status());
        assertEquals(NextAction.ASK_PASSENGER_COUNT, result.nextAction());
    }

    // ── Step 7: summary ───────────────────────────────────────────────────────────────

    @Test
    void summaryReportsFlightPassengersAndAReconcilingFareBreakdown() {
        twoPassengerBookingReadyForDetails();
        service.savePassengerDetails(CONVERSATION, List.of(
                new PassengerDetail(1, "Neel Jain", "neel@gmail.com"),
                new PassengerDetail(2, "Rahul Sharma", "rahul@gmail.com")));

        BookingSummary summary = service.buildSummary(CONVERSATION);

        assertEquals(BookingSummary.SUCCESS, summary.status());
        assertEquals("IndiGo", summary.airline());
        assertEquals("Delhi", summary.originCity());
        assertEquals("Goa", summary.destinationCity());
        assertEquals(2, summary.passengers().size());
        assertEquals("neel@gmail.com", summary.passengers().get(0).email());

        // base + taxes must equal the total the customer is quoted.
        assertEquals(new BigDecimal("8400.00"), summary.baseFare());
        assertEquals(new BigDecimal("600.00"), summary.taxesAndFees());
        assertEquals(new BigDecimal("9000.00"), summary.grandTotal());
        assertEquals(summary.grandTotal(), summary.baseFare().add(summary.taxesAndFees()));

        assertEquals("8980345600", summary.forwardToNumber());
        assertEquals(NextAction.ASK_CUSTOMER_TO_FORWARD, summary.nextAction());
        assertNotNull(summary.fareCapturedAt());
    }

    @Test
    void summaryIsRefusedWhileAnyPassengerIsIncomplete() {
        twoPassengerBookingReadyForDetails();
        service.savePassengerDetails(CONVERSATION,
                List.of(new PassengerDetail(1, "Neel Jain", "neel@gmail.com")));

        BookingSummary summary = service.buildSummary(CONVERSATION);

        assertEquals(BookingSummary.ERROR, summary.status());
        assertEquals(NextAction.ASK_PASSENGER_DETAILS, summary.nextAction());
        assertTrue(summary.message().contains("Passenger 2"));
    }

    @Test
    void summaryOmitsTheSplitWhenTheSupplierGaveNoBaseFare() {
        seedSession(session -> {
            session.setOffers(List.of(new FlightOfferSnapshot(101, "IndiGo", "6E", "Delhi", "Goa",
                    "2026-08-05", "08:20", "10:30", "2h 10m (Non stop)", 0, null,
                    null, null, new BigDecimal("9000.00"), new BigDecimal("9000.00"),
                    new BigDecimal("4500.00"), 1, 0, 0, Instant.now())));
            session.setNextFlightId(102);
            session.setSelectedFlightId(101);
            session.setPassengerCount(1);
            session.setPassengers(List.of(new PassengerDetail(1, "Neel Jain", "neel@gmail.com")));
            session.setStage(BookingStage.PASSENGER_DETAILS_COMPLETE);
        });

        BookingSummary summary = service.buildSummary(CONVERSATION);

        assertEquals(BookingSummary.SUCCESS, summary.status());
        assertNull(summary.baseFare());
        assertNull(summary.taxesAndFees());
        assertEquals(new BigDecimal("9000.00"), summary.grandTotal());
    }

    @Test
    void couponDiscountIsSurfacedAsItsOwnLine() {
        seedSession(session -> {
            session.setOffers(List.of(new FlightOfferSnapshot(101, "IndiGo", "6E", "Delhi", "Goa",
                    "2026-08-05", "08:20", "10:30", "2h 10m (Non stop)", 0, null,
                    new BigDecimal("8400.00"), new BigDecimal("600.00"),
                    new BigDecimal("9000.00"), new BigDecimal("8100.00"),
                    new BigDecimal("9000.00"), 1, 0, 0, Instant.now())));
            session.setNextFlightId(102);
            session.setSelectedFlightId(101);
            session.setPassengerCount(1);
            session.setPassengers(List.of(new PassengerDetail(1, "Neel Jain", "neel@gmail.com")));
            session.setStage(BookingStage.PASSENGER_DETAILS_COMPLETE);
        });

        BookingSummary summary = service.buildSummary(CONVERSATION);

        assertEquals(new BigDecimal("900.00"), summary.discount());
        assertEquals(new BigDecimal("8100.00"), summary.grandTotal());
    }

    // ── Continuity guarantees ─────────────────────────────────────────────────────────

    @Test
    void theWholeJourneyRunsInOneConversationWithoutRepeatingAStep() {
        // Search states 2 passengers, so the count is never asked for.
        service.recordOffers(CONVERSATION, List.of(offerFor(2), offer("Air India")), true);
        assertEquals(NextAction.ASK_FLIGHT_SELECTION, service.currentState(CONVERSATION).nextAction());

        assertEquals(NextAction.ASK_PASSENGER_DETAILS,
                service.selectFlight(CONVERSATION, 101).nextAction());

        assertEquals(NextAction.GENERATE_SUMMARY, service.savePassengerDetails(CONVERSATION, List.of(
                new PassengerDetail(1, "Neel Jain", "neel@gmail.com"),
                new PassengerDetail(2, "Rahul Sharma", "rahul@gmail.com"))).nextAction());

        assertEquals(BookingSummary.SUCCESS, service.buildSummary(CONVERSATION).status());
        assertEquals(NextAction.ASK_CUSTOMER_TO_FORWARD,
                service.currentState(CONVERSATION).nextAction());
    }

    @Test
    void aNewSearchClearsTheOldSelectionSoNoStaleFlightIsCarried() {
        service.recordOffers(CONVERSATION, List.of(offerFor(1)), false);
        service.selectFlight(CONVERSATION, 101);
        assertEquals(101, service.currentState(CONVERSATION).selectedFlightId());

        service.recordOffers(CONVERSATION, List.of(offer("Vistara")), false);

        BookingStateView state = service.currentState(CONVERSATION);
        assertNull(state.selectedFlightId());
        assertEquals(NextAction.ASK_FLIGHT_SELECTION, state.nextAction());
    }

    @Test
    void resetDropsEverything() {
        twoPassengerBookingReadyForDetails();
        service.clear(CONVERSATION);

        BookingStateView state = service.currentState(CONVERSATION);
        assertEquals(BookingStage.NEW, state.stage());
        assertEquals(NextAction.SEARCH_FLIGHTS, state.nextAction());
        assertNull(state.selectedFlightId());
    }

    @Test
    void aCorruptStoredSessionDoesNotResurrectAHalfBooking() {
        // JpaBookingSessionStore returns empty on unreadable state; the flow must restart clean
        // rather than proceed with a partially-known booking.
        BookingStateView state = service.currentState("whatsapp:unknown");

        assertEquals(BookingStage.NEW, state.stage());
        assertEquals(NextAction.SEARCH_FLIGHTS, state.nextAction());
        assertFalse(state.outstandingDetails().isEmpty() && state.passengerCount() != null);
    }

    @Test
    void retainedOffersAreBoundedButIdsRemainMonotonic() {
        properties.getBooking().setMaxRetainedOffers(3);
        for (int i = 0; i < 4; i++) {
            service.recordOffers(CONVERSATION, List.of(offer("Carrier" + i)), false);
        }
        BookingSession stored = store.find(CONVERSATION).orElseThrow();

        assertEquals(3, stored.getOffers().size());
        assertEquals(105, stored.getNextFlightId());
        // The evicted id is reported unknown rather than resolving to a different flight.
        assertEquals(BookingStateView.ERROR, service.selectFlight(CONVERSATION, 101).status());
    }

    // ── Fixtures ──────────────────────────────────────────────────────────────────────

    private List<FlightOfferSnapshot> recordTwoOffers(int passengers) {
        return service.recordOffers(CONVERSATION,
                List.of(offerFor(passengers), offer("Air India")), false);
    }

    private void twoPassengerBookingReadyForDetails() {
        service.recordOffers(CONVERSATION, List.of(offerFor(2)), true);
        service.selectFlight(CONVERSATION, 101);
    }

    private FlightOfferSnapshot offerFor(int passengers) {
        return new FlightOfferSnapshot(0, "IndiGo", "6E", "Delhi", "Goa", "2026-08-05",
                "08:20", "10:30", "2h 10m (Non stop)", 0, "3",
                new BigDecimal("8400.00"), new BigDecimal("600.00"),
                new BigDecimal("9000.00"), new BigDecimal("9000.00"), new BigDecimal("4500.00"),
                passengers, 0, 0, null);
    }

    private FlightOfferSnapshot offer(String airline) {
        return new FlightOfferSnapshot(0, airline, "XX", "Delhi", "Goa", "2026-08-05",
                "11:00", "13:20", "2h 20m (Non stop)", 0, null,
                new BigDecimal("9800.00"), new BigDecimal("700.00"),
                new BigDecimal("10500.00"), new BigDecimal("10500.00"), new BigDecimal("5250.00"),
                1, 0, 0, null);
    }

    private FlightOfferSnapshot offerWithId(int id, String airline, int passengers, Instant capturedAt) {
        return new FlightOfferSnapshot(id, airline, "6E", "Delhi", "Goa", "2026-08-05",
                "08:20", "10:30", "2h 10m (Non stop)", 0, null,
                new BigDecimal("8400.00"), new BigDecimal("600.00"),
                new BigDecimal("9000.00"), new BigDecimal("9000.00"), new BigDecimal("9000.00"),
                passengers, 0, 0, capturedAt);
    }

    private void seedSession(java.util.function.Consumer<BookingSession> mutator) {
        BookingSession session = new BookingSession(CONVERSATION);
        mutator.accept(session);
        store.save(session);
    }

    /** Stands in for the JPA store; keeps the state machine tests free of a database. */
    private static class InMemoryStore implements BookingSessionStore {

        private final Map<String, BookingSession> sessions = new HashMap<>();

        @Override
        public Optional<BookingSession> find(String conversationId) {
            return Optional.ofNullable(sessions.get(conversationId));
        }

        @Override
        public void save(BookingSession session) {
            sessions.put(session.getConversationId(), session);
        }

        @Override
        public void delete(String conversationId) {
            sessions.remove(conversationId);
        }
    }
}
