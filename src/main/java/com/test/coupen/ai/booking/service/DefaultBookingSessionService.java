package com.test.coupen.ai.booking.service;

import com.test.coupen.ai.booking.model.BookingSession;
import com.test.coupen.ai.booking.model.BookingStage;
import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.BookingSummary;
import com.test.coupen.ai.booking.model.FlightOfferSnapshot;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.model.PassengerDetail;
import com.test.coupen.ai.booking.store.BookingSessionStore;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.service.ConversationScopedStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * The booking state machine.
 *
 * <p>Two invariants drive most of the code here:</p>
 * <ul>
 *   <li><strong>A selection is never lost or silently re-pointed.</strong> Flight ids are
 *       monotonic per conversation, so a later search cannot make an earlier id mean a different
 *       flight, and the chosen fare is read from the frozen snapshot rather than re-derived.</li>
 *   <li><strong>A total is never quoted for a passenger mix it was not priced for.</strong> If
 *       the customer changes the head count after selecting, the fare is marked stale and a fresh
 *       search is demanded instead of scaling the old number.</li>
 * </ul>
 */
@Service
public class DefaultBookingSessionService implements BookingSessionService, ConversationScopedStore {

    private static final Logger log = LoggerFactory.getLogger(DefaultBookingSessionService.class);

    private static final Pattern EMAIL = Pattern.compile(
            "^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}$");
    private static final int MAX_NAME_LENGTH = 80;

    private final BookingSessionStore store;
    private final TravelAgentProperties properties;

    public DefaultBookingSessionService(BookingSessionStore store, TravelAgentProperties properties) {
        this.store = store;
        this.properties = properties;
    }

    // ── Search results ────────────────────────────────────────────────────────────────

    @Override
    public List<FlightOfferSnapshot> recordOffers(String conversationId,
                                                  List<FlightOfferSnapshot> offers,
                                                  boolean passengerCountStated) {
        BookingSession session = load(conversationId);
        Instant capturedAt = Instant.now();

        List<FlightOfferSnapshot> assigned = new ArrayList<>(offers.size());
        for (FlightOfferSnapshot offer : offers) {
            assigned.add(withId(offer, session.assignNextFlightId(), capturedAt));
        }

        List<FlightOfferSnapshot> retained = new ArrayList<>(session.getOffers());
        retained.addAll(assigned);
        session.setOffers(evictOldest(retained, properties.getBooking().getMaxRetainedOffers()));

        session.setLastSearchAt(capturedAt);
        session.setStage(BookingStage.OFFERS_PRESENTED);

        // A new search invalidates a prior pick — the customer is choosing again.
        session.setSelectedFlightId(null);
        session.setRepricingRequired(false);

        // Only treat the head count as known when the customer actually said it. A search that
        // defaulted to one adult must not silently become "you told me it's 1 passenger".
        if (passengerCountStated && !assigned.isEmpty()) {
            int stated = assigned.get(0).pricedForPassengers();
            session.setPassengerCount(stated);
            session.resizePassengers(stated);
        }

        store.save(session);
        log.info("Offers recorded | conversationId={} count={} ids={}..{} passengerCountStated={}",
                conversationId, assigned.size(),
                assigned.isEmpty() ? "-" : assigned.get(0).flightId(),
                assigned.isEmpty() ? "-" : assigned.get(assigned.size() - 1).flightId(),
                passengerCountStated);
        return assigned;
    }

    // ── Step 2: flight selection ──────────────────────────────────────────────────────

    @Override
    public BookingStateView selectFlight(String conversationId, int flightId) {
        BookingSession session = load(conversationId);

        Optional<FlightOfferSnapshot> match = session.findOffer(flightId);
        if (match.isEmpty()) {
            String available = describeSelectableIds(session);
            log.info("Unknown flight id selected | conversationId={} flightId={}", conversationId, flightId);
            return BookingStateView.error(
                    "Flight ID " + flightId + " is not one of the options offered in this chat. "
                            + available,
                    session.getStage(),
                    session.getOffers().isEmpty() ? NextAction.SEARCH_FLIGHTS : NextAction.ASK_FLIGHT_SELECTION);
        }

        FlightOfferSnapshot offer = match.get();
        if (isExpired(offer)) {
            log.info("Expired offer selected | conversationId={} flightId={}", conversationId, flightId);
            return BookingStateView.error(
                    "That fare was quoted more than " + properties.getBooking().getOfferValidityMinutes()
                            + " minutes ago and is no longer valid. Run a fresh flight search for the "
                            + "same route and date, then show the new options.",
                    session.getStage(), NextAction.SEARCH_FLIGHTS);
        }

        session.setSelectedFlightId(flightId);
        session.setStage(BookingStage.FLIGHT_SELECTED);
        session.setRepricingRequired(false);

        // Head count carried from the search: do not ask again (requirement Step 3).
        if (session.getPassengerCount() != null) {
            session.resizePassengers(session.getPassengerCount());
            session.setStage(BookingStage.PASSENGER_COUNT_SET);
        }

        store.save(session);
        log.info("Flight selected | conversationId={} flightId={} flight={}",
                conversationId, flightId, offer.describe());
        return describe(session, BookingStateView.SUCCESS, null);
    }

    // ── Steps 3 & 4: passenger count ──────────────────────────────────────────────────

    @Override
    public BookingStateView setPassengerCount(String conversationId, int passengerCount) {
        BookingSession session = load(conversationId);

        int max = properties.getBooking().getMaxPassengers();
        if (passengerCount < 1 || passengerCount > max) {
            return BookingStateView.error(
                    "Passenger count must be between 1 and " + max + ".",
                    session.getStage(), NextAction.ASK_PASSENGER_COUNT);
        }

        Optional<FlightOfferSnapshot> selected = session.selectedOffer();
        if (selected.isEmpty()) {
            return BookingStateView.error(
                    "No flight has been selected yet. Ask the customer for the Flight ID first.",
                    session.getStage(),
                    session.getOffers().isEmpty() ? NextAction.SEARCH_FLIGHTS : NextAction.ASK_FLIGHT_SELECTION);
        }

        FlightOfferSnapshot offer = selected.get();
        if (passengerCount != offer.pricedForPassengers()) {
            // The stored fare covers a different number of travellers. Scaling it would be a
            // fabricated price, so the fare is invalidated and a re-search demanded.
            session.setPassengerCount(passengerCount);
            session.resizePassengers(passengerCount);
            session.setRepricingRequired(true);
            store.save(session);

            log.info("Passenger count differs from priced mix | conversationId={} stated={} pricedFor={}",
                    conversationId, passengerCount, offer.pricedForPassengers());
            return describe(session, BookingStateView.SUCCESS,
                    "The selected fare was priced for " + offer.pricedForPassengers()
                            + " passenger(s), not " + passengerCount + ". Run searchFlights again for "
                            + "the same route and date with the correct passenger count, show the new "
                            + "options, and ask the customer to pick a Flight ID again. Do not quote "
                            + "the previous price.");
        }

        session.setPassengerCount(passengerCount);
        session.resizePassengers(passengerCount);
        session.setRepricingRequired(false);
        session.setStage(BookingStage.PASSENGER_COUNT_SET);
        store.save(session);

        log.info("Passenger count set | conversationId={} count={}", conversationId, passengerCount);
        return describe(session, BookingStateView.SUCCESS, null);
    }

    // ── Steps 5 & 6: passenger details ────────────────────────────────────────────────

    @Override
    public BookingStateView savePassengerDetails(String conversationId, List<PassengerDetail> passengers) {
        BookingSession session = load(conversationId);

        if (session.selectedOffer().isEmpty()) {
            return BookingStateView.error(
                    "No flight has been selected yet. Ask the customer for the Flight ID first.",
                    session.getStage(),
                    session.getOffers().isEmpty() ? NextAction.SEARCH_FLIGHTS : NextAction.ASK_FLIGHT_SELECTION);
        }
        if (session.getPassengerCount() == null) {
            return BookingStateView.error(
                    "The number of passengers is not known yet. Ask how many people are travelling.",
                    session.getStage(), NextAction.ASK_PASSENGER_COUNT);
        }
        if (passengers == null || passengers.isEmpty()) {
            return BookingStateView.error(
                    "No passenger details were supplied.",
                    session.getStage(), NextAction.ASK_PASSENGER_DETAILS);
        }

        int count = session.getPassengerCount();
        List<String> rejections = new ArrayList<>();
        String contactEmail = null;

        for (PassengerDetail incoming : passengers) {
            if (incoming == null) {
                continue;
            }
            int position = incoming.position();
            if (position < 1 || position > count) {
                rejections.add("Passenger " + position + " is outside the booking (there are "
                        + count + " passengers).");
                continue;
            }
            String name = sanitiseName(incoming.fullName());
            if (StringUtils.hasText(incoming.fullName()) && name == null) {
                rejections.add("Passenger " + position + ": the name provided is not usable.");
            }
            String email = sanitiseEmail(incoming.email());
            if (StringUtils.hasText(incoming.email()) && email == null) {
                rejections.add("Passenger " + position + ": '" + incoming.email()
                        + "' is not a valid email address.");
            }
            if (email != null && contactEmail == null) {
                contactEmail = email;
            }
            if (name == null && email == null) {
                continue;
            }
            session.upsertPassenger(new PassengerDetail(position, name, email));
        }

        // One contact email covers the whole booking. Enforced here rather than in the tool
        // schema, so the model can keep emitting the flat passenger list it produces naturally,
        // and so a customer who gives every name first and the email afterwards still completes:
        // the email arrives attached to one passenger and is applied to all of them.
        if (contactEmail != null) {
            for (int position = 1; position <= count; position++) {
                session.upsertPassenger(new PassengerDetail(position, null, contactEmail));
            }
        }

        boolean complete = session.allPassengerDetailsCollected();
        session.setStage(complete
                ? BookingStage.PASSENGER_DETAILS_COMPLETE
                : BookingStage.COLLECTING_PASSENGER_DETAILS);
        store.save(session);

        // Never log names or email addresses — this is customer PII in a retained log stream.
        log.info("Passenger details saved | conversationId={} complete={}/{} rejected={}",
                conversationId, session.getPassengers().stream().filter(PassengerDetail::isComplete).count(),
                count, rejections.size());

        String message = rejections.isEmpty() ? null : String.join(" ", rejections);
        return describe(session, BookingStateView.SUCCESS, message);
    }

    // ── Step 7: summary ───────────────────────────────────────────────────────────────

    @Override
    public BookingSummary buildSummary(String conversationId) {
        BookingSession session = load(conversationId);

        Optional<FlightOfferSnapshot> selected = session.selectedOffer();
        if (selected.isEmpty()) {
            return summaryError(session,
                    "No flight has been selected yet. Ask the customer for the Flight ID first.",
                    session.getOffers().isEmpty() ? NextAction.SEARCH_FLIGHTS : NextAction.ASK_FLIGHT_SELECTION);
        }
        if (session.isRepricingRequired()) {
            return summaryError(session,
                    "The selected fare does not match the current passenger count. Run searchFlights "
                            + "again before producing a summary.",
                    NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT);
        }
        if (session.getPassengerCount() == null) {
            return summaryError(session,
                    "The number of passengers is not known yet.", NextAction.ASK_PASSENGER_COUNT);
        }
        if (!session.allPassengerDetailsCollected()) {
            return summaryError(session,
                    "Passenger details are incomplete: " + String.join("; ", outstanding(session)),
                    NextAction.ASK_PASSENGER_DETAILS);
        }

        FlightOfferSnapshot offer = selected.get();
        session.setStage(BookingStage.READY_TO_FORWARD);
        store.save(session);

        log.info("Booking summary generated | conversationId={} flightId={} passengers={} total={}",
                conversationId, offer.flightId(), session.getPassengerCount(), offer.grandTotal());

        return new BookingSummary(
                BookingSummary.SUCCESS,
                null,
                offer.airline(),
                offer.originCity(),
                offer.destinationCity(),
                offer.departureDate(),
                offer.departureTime(),
                offer.arrivalTime(),
                offer.duration(),
                offer.stops(),
                List.copyOf(session.getPassengers()),
                "INR",
                offer.baseFare(),
                offer.taxesAndFees(),
                offer.discount(),
                offer.grandTotal(),
                properties.getBooking().getForwardToNumber(),
                String.valueOf(offer.capturedAt()),
                NextAction.ASK_CUSTOMER_TO_FORWARD);
    }

    @Override
    public BookingStateView currentState(String conversationId) {
        return describe(load(conversationId), BookingStateView.SUCCESS, null);
    }

    /** Wired into the conversation reset command so "start over" really does start over. */
    @Override
    public void clear(String conversationId) {
        store.delete(conversationId);
        log.info("Booking session cleared | conversationId={}", conversationId);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────────────

    private BookingSession load(String conversationId) {
        return store.find(conversationId).orElseGet(() -> new BookingSession(conversationId));
    }

    private FlightOfferSnapshot withId(FlightOfferSnapshot offer, int id, Instant capturedAt) {
        return new FlightOfferSnapshot(id, offer.airline(), offer.airlineCode(),
                offer.originCity(), offer.destinationCity(), offer.departureDate(),
                offer.departureTime(), offer.arrivalTime(), offer.duration(), offer.stops(),
                offer.seatsLeft(), offer.baseFare(), offer.taxesAndFees(),
                offer.totalBeforeCoupon(), offer.grandTotal(), offer.pricePerAdult(),
                offer.pricedForAdults(), offer.pricedForChildren(), offer.pricedForInfants(),
                capturedAt);
    }

    private List<FlightOfferSnapshot> evictOldest(List<FlightOfferSnapshot> offers, int max) {
        if (offers.size() <= max) {
            return offers;
        }
        return offers.stream()
                .sorted(Comparator.comparingInt(FlightOfferSnapshot::flightId))
                .skip(offers.size() - (long) max)
                .toList();
    }

    private boolean isExpired(FlightOfferSnapshot offer) {
        if (offer.capturedAt() == null) {
            return true;
        }
        Duration validity = Duration.ofMinutes(properties.getBooking().getOfferValidityMinutes());
        return offer.capturedAt().plus(validity).isBefore(Instant.now());
    }

    private String describeSelectableIds(BookingSession session) {
        List<FlightOfferSnapshot> latest = session.latestOffers();
        if (latest.isEmpty()) {
            return "No flight options have been shown yet — run a flight search first.";
        }
        String ids = latest.stream()
                .filter(o -> !isExpired(o))
                .map(o -> String.valueOf(o.flightId()))
                .reduce((a, b) -> a + ", " + b)
                .orElse("");
        return ids.isEmpty()
                ? "The options shown earlier have expired — run a fresh flight search."
                : "Valid Flight IDs are: " + ids + ".";
    }

    private BookingStateView describe(BookingSession session, String status, String message) {
        NextAction nextAction = nextAction(session);
        String flightLine = session.selectedOffer().map(FlightOfferSnapshot::describe).orElse(null);
        long collected = session.getPassengers().stream().filter(PassengerDetail::isComplete).count();

        return new BookingStateView(
                status,
                message,
                session.getStage(),
                nextAction,
                session.getSelectedFlightId(),
                flightLine,
                session.getPassengerCount(),
                (int) collected,
                outstanding(session));
    }

    /**
     * The single source of truth for "what happens next". Ordered by dependency, so the flow can
     * only ever move forward and can never skip a prerequisite.
     */
    private NextAction nextAction(BookingSession session) {
        if (session.isRepricingRequired()) {
            return NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT;
        }
        if (session.getOffers().isEmpty()) {
            return NextAction.SEARCH_FLIGHTS;
        }
        if (session.getSelectedFlightId() == null) {
            return NextAction.ASK_FLIGHT_SELECTION;
        }
        if (session.getPassengerCount() == null) {
            return NextAction.ASK_PASSENGER_COUNT;
        }
        if (!session.allPassengerDetailsCollected()) {
            return NextAction.ASK_PASSENGER_DETAILS;
        }
        if (session.getStage() == BookingStage.READY_TO_FORWARD) {
            return NextAction.ASK_CUSTOMER_TO_FORWARD;
        }
        return NextAction.GENERATE_SUMMARY;
    }

    private List<String> outstanding(BookingSession session) {
        if (session.getPassengerCount() == null) {
            return List.of();
        }
        return session.getPassengers().stream()
                .filter(p -> !p.isComplete())
                .map(p -> "Passenger " + p.position() + ": " + p.missingFieldsLabel())
                .toList();
    }

    private BookingSummary summaryError(BookingSession session, String message, NextAction nextAction) {
        log.info("Summary refused | conversationId={} stage={} reason={}",
                session.getConversationId(), session.getStage(), nextAction);
        return new BookingSummary(BookingSummary.ERROR, message,
                null, null, null, null, null, null, null, null,
                List.of(), "INR", null, null, null, null,
                properties.getBooking().getForwardToNumber(), null, nextAction);
    }

    private String sanitiseName(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String cleaned = raw.replaceAll("[\\r\\n\\t]", " ").replaceAll("\\s{2,}", " ").trim();
        if (cleaned.length() < 2 || cleaned.length() > MAX_NAME_LENGTH) {
            return null;
        }
        return cleaned;
    }

    private String sanitiseEmail(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String cleaned = raw.trim().toLowerCase(Locale.ROOT);
        return EMAIL.matcher(cleaned).matches() ? cleaned : null;
    }
}
