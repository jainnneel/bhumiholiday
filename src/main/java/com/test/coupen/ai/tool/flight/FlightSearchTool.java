package com.test.coupen.ai.tool.flight;

import com.test.coupen.ai.booking.model.FlightOfferSnapshot;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.AiTool;
import com.test.coupen.ai.tool.ToolConversation;
import com.test.coupen.service.FlightService;
import com.test.coupen.service.ResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Exposes the existing flight search as a Spring AI tool.
 *
 * <p>This class contains <strong>no</strong> search logic. It validates what the model asked
 * for, resolves city names to supplier airport labels, delegates to
 * {@link FlightService#getData}, and projects the result into a compact, LLM-friendly shape.
 * Pricing, discounting and sorting all remain the responsibility of {@code FlightService}.</p>
 */
@Component
public class FlightSearchTool implements AiTool {

    private static final Logger log = LoggerFactory.getLogger(FlightSearchTool.class);

    /** {@code FlightService} treats this literal as "no coupon". */
    private static final String NO_COUPON = "null";

    private final FlightService flightService;
    private final AirportResolver airportResolver;
    private final BookingSessionService bookingSessionService;
    private final TravelAgentProperties properties;
    private final ZoneId zoneId;

    public FlightSearchTool(FlightService flightService,
                            AirportResolver airportResolver,
                            BookingSessionService bookingSessionService,
                            TravelAgentProperties properties) {
        this.flightService = flightService;
        this.airportResolver = airportResolver;
        this.bookingSessionService = bookingSessionService;
        this.properties = properties;
        this.zoneId = ZoneId.of(properties.getTimezone());
    }

    @Tool(name = "searchFlights", description = """
            Search real, bookable flights for a one-way journey and return live fares.
            Call this ONLY when the origin city, the destination city and the departure date are
            all known. Never call it with a guessed or placeholder value — ask the customer instead.
            Returns the cheapest options first, with airline, timings, duration, stop count and price.
            """)
    public FlightSearchResult searchFlights(
            @ToolParam(description = "Departure city or airport, as the customer said it. "
                    + "Examples: 'Delhi', 'New Delhi', 'DEL'.")
            String origin,

            @ToolParam(description = "Arrival city or airport, as the customer said it. "
                    + "Examples: 'Goa', 'Mumbai', 'BOM'.")
            String destination,

            @ToolParam(description = "Departure date in strict ISO format yyyy-MM-dd. "
                    + "Resolve relative wording such as 'today', 'tomorrow' or 'kal' against the "
                    + "current date given in your instructions before calling.")
            String departureDate,

            @ToolParam(required = false, description = "Adults aged 12 and over. Defaults to 1.")
            Integer adults,

            @ToolParam(required = false, description = "Children aged 2 to 11. Defaults to 0.")
            Integer children,

            @ToolParam(required = false, description = "Infants under 2. Defaults to 0.")
            Integer infants,

            @ToolParam(required = false, description = "Discount coupon code, only if the customer "
                    + "explicitly provided one. Never invent a code.")
            String couponCode,

            ToolContext toolContext) {

        int adultCount = defaultIfNull(adults, 1);
        int childCount = defaultIfNull(children, 0);
        int infantCount = defaultIfNull(infants, 0);

        // Whether the customer actually told us the head count, as opposed to us defaulting to a
        // single adult. Drives whether the booking flow asks for a passenger count later on
        // (requirement: do not ask again if it was already captured during the search).
        boolean passengerCountStated = adults != null || children != null || infants != null;

        log.info("TOOL searchFlights invoked | origin='{}' destination='{}' date='{}' "
                        + "adults={} children={} infants={} coupon={}",
                origin, destination, departureDate, adultCount, childCount, infantCount,
                StringUtils.hasText(couponCode) ? "present" : "none");

        // ── Validation ────────────────────────────────────────────────────────────────
        if (!StringUtils.hasText(origin) || !StringUtils.hasText(destination)) {
            return FlightSearchResult.validationError(
                    "Origin and destination are both required. Ask the customer for the missing one.");
        }
        if (origin.trim().equalsIgnoreCase(destination.trim())) {
            return FlightSearchResult.validationError(
                    "Origin and destination are the same. Ask the customer to confirm the route.");
        }

        Optional<LocalDate> parsedDate = parseDate(departureDate);
        if (parsedDate.isEmpty()) {
            return FlightSearchResult.validationError(
                    "Departure date could not be understood. Ask the customer for the travel date "
                            + "and pass it as yyyy-MM-dd.");
        }
        LocalDate date = parsedDate.get();
        LocalDate today = LocalDate.now(zoneId);
        if (date.isBefore(today)) {
            return FlightSearchResult.validationError(
                    "That travel date is in the past. Ask the customer for a future date.");
        }
        int maxAdvance = properties.getFlight().getMaxAdvanceBookingDays();
        if (date.isAfter(today.plusDays(maxAdvance))) {
            return FlightSearchResult.validationError(
                    "Flights can only be searched up to " + maxAdvance + " days ahead. "
                            + "Ask the customer for a nearer date.");
        }

        Optional<String> passengerError = validatePassengers(adultCount, childCount, infantCount);
        if (passengerError.isPresent()) {
            return FlightSearchResult.validationError(passengerError.get());
        }

        // ── Resolve cities to supplier airport labels ─────────────────────────────────
        Airport from;
        Airport to;
        try {
            Optional<Airport> resolvedFrom = airportResolver.resolve(origin);
            if (resolvedFrom.isEmpty()) {
                return FlightSearchResult.validationError(
                        "No airport matched '" + origin + "'. Ask the customer to confirm the departure city.");
            }
            Optional<Airport> resolvedTo = airportResolver.resolve(destination);
            if (resolvedTo.isEmpty()) {
                return FlightSearchResult.validationError(
                        "No airport matched '" + destination + "'. Ask the customer to confirm the arrival city.");
            }
            from = resolvedFrom.get();
            to = resolvedTo.get();
        } catch (Exception ex) {
            log.error("Airport resolution failed | origin='{}' destination='{}'", origin, destination, ex);
            return FlightSearchResult.upstreamError(properties.getFallbackMessage());
        }

        if (from.iataCode().equalsIgnoreCase(to.iataCode())) {
            return FlightSearchResult.validationError(
                    "Both cities resolved to the same airport (" + from.iataCode()
                            + "). Ask the customer to confirm the route.");
        }

        // ── Delegate to the existing search API ───────────────────────────────────────
        List<ResponseDto> results;
        try {
            results = flightService.getData(
                    from.iataCode(),
                    to.iataCode(),
                    from.label(),
                    to.label(),
                    date.toString(),                       // FlightService expects yyyy-MM-dd
                    adultCount,
                    childCount,
                    infantCount,
                    StringUtils.hasText(couponCode) ? couponCode.trim() : NO_COUPON);
        } catch (Exception ex) {
            // Covers BadRequestException (invalid coupon), IOException and supplier parse errors.
            log.error("Flight search failed | {}->{} on {} | adults={} children={} infants={}",
                    from.iataCode(), to.iataCode(), date, adultCount, childCount, infantCount, ex);
            return FlightSearchResult.upstreamError(properties.getFallbackMessage());
        }

        if (results == null || results.isEmpty()) {
            log.info("Flight search returned no inventory | {}->{} on {}",
                    from.iataCode(), to.iataCode(), date);
            return new FlightSearchResult(FlightSearchResult.Status.NO_RESULTS,
                    "No flights are available on this route for the selected date.",
                    from.cityName(), to.cityName(), date.toString(),
                    adultCount, childCount, infantCount, "INR", 0, List.of(),
                    NextAction.SEARCH_FLIGHTS);
        }

        List<FlightOfferSnapshot> quoted = results.stream()
                .map(dto -> toSnapshot(dto, from, to, date, adultCount, childCount, infantCount))
                .flatMap(Optional::stream)
                .sorted(Comparator.comparing(FlightOfferSnapshot::grandTotal))
                .limit(properties.getFlight().getMaxOptionsReturned())
                .toList();

        if (quoted.isEmpty()) {
            log.warn("All {} supplier rows were unusable after mapping | {}->{} on {}",
                    results.size(), from.iataCode(), to.iataCode(), date);
            return FlightSearchResult.upstreamError(properties.getFallbackMessage());
        }

        // Freeze the quote against the conversation and stamp each option with the id the
        // customer will reply with. Selection later reads this snapshot, never a fresh search,
        // so the flight and fare they picked cannot drift underneath them.
        List<FlightOfferSnapshot> persisted;
        try {
            persisted = bookingSessionService.recordOffers(
                    ToolConversation.conversationId(toolContext), quoted, passengerCountStated);
        } catch (Exception ex) {
            log.error("Unable to persist quoted offers | {}->{} on {}",
                    from.iataCode(), to.iataCode(), date, ex);
            return FlightSearchResult.upstreamError(properties.getFallbackMessage());
        }

        List<FlightOption> options = persisted.stream().map(this::toOption).toList();

        log.info("TOOL searchFlights result | {}->{} on {} | supplierRows={} returned={} "
                        + "flightIds={}..{} cheapest={}",
                from.iataCode(), to.iataCode(), date, results.size(), options.size(),
                options.get(0).flightId(), options.get(options.size() - 1).flightId(),
                options.get(0).totalPayablePrice());

        return new FlightSearchResult(FlightSearchResult.Status.SUCCESS, null,
                from.cityName(), to.cityName(), date.toString(),
                adultCount, childCount, infantCount, "INR",
                results.size(), options, NextAction.ASK_FLIGHT_SELECTION);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────────────

    private Optional<String> validatePassengers(int adults, int children, int infants) {
        if (adults < 1) {
            return Optional.of("At least one adult is required for a booking.");
        }
        if (children < 0 || infants < 0) {
            return Optional.of("Passenger counts cannot be negative.");
        }
        if (infants > adults) {
            return Optional.of("There cannot be more infants than adults. Ask the customer to confirm.");
        }
        int max = properties.getFlight().getMaxPassengers();
        if (adults + children + infants > max) {
            return Optional.of("A single search supports at most " + max
                    + " passengers. Ask the customer to split the booking.");
        }
        return Optional.empty();
    }

    private Optional<LocalDate> parseDate(String value) {
        if (!StringUtils.hasText(value)) {
            return Optional.empty();
        }
        try {
            return Optional.of(LocalDate.parse(value.trim()));
        } catch (DateTimeParseException ex) {
            log.warn("Model supplied an unparseable departure date: '{}'", value);
            return Optional.empty();
        }
    }

    /**
     * Projects a supplier row onto a {@link FlightOfferSnapshot}. Every field on
     * {@link ResponseDto} is nullable in practice — unknown carrier codes yield a null
     * airline name, and prices arrive as strings — so each read is guarded. A row we
     * cannot price is dropped rather than surfaced with a wrong number.
     *
     * <p>The base-fare / tax split is only carried through when the supplier reported a base
     * fare. Otherwise both stay null and the summary shows the total alone: a fabricated split
     * on a fare quote is worse than an absent one.</p>
     */
    private Optional<FlightOfferSnapshot> toSnapshot(ResponseDto dto, Airport from, Airport to,
                                                     LocalDate date,
                                                     int adults, int children, int infants) {
        if (dto == null) {
            return Optional.empty();
        }
        BigDecimal total = toAmount(dto.getPrice());
        if (total == null) {
            log.warn("Dropping supplier row with unparseable price: '{}'", dto.getPrice());
            return Optional.empty();
        }
        BigDecimal payable = Optional.ofNullable(toAmount(dto.getDiscPrice())).orElse(total);

        String airlineCode = Optional.ofNullable(dto.getAirCode()).orElse("");
        String airline = Optional.ofNullable(dto.getFlightName())
                .filter(StringUtils::hasText)
                .orElseGet(() -> StringUtils.hasText(airlineCode) ? airlineCode : "Airline");

        BigDecimal baseFare = toAmount(dto.getBaseFareTotal());
        BigDecimal taxes = toAmount(dto.getTaxesTotal());
        if (baseFare == null || taxes == null) {
            baseFare = null;
            taxes = null;
        }

        // flightId is assigned by the booking service, which owns the conversation-scoped counter.
        return Optional.of(new FlightOfferSnapshot(
                0,
                airline,
                airlineCode,
                from.cityName(),
                to.cityName(),
                date.toString(),
                Optional.ofNullable(dto.getFromTime()).orElse(""),
                Optional.ofNullable(dto.getToTime()).orElse(""),
                Optional.ofNullable(dto.getDuration()).orElse(""),
                dto.getStops(),
                Optional.ofNullable(dto.getSeatLeft()).filter(StringUtils::hasText).orElse(null),
                baseFare,
                taxes,
                total,
                payable,
                Optional.ofNullable(toAmount(dto.getPerPerson())).orElse(BigDecimal.ZERO),
                adults,
                children,
                infants,
                null));
    }

    private FlightOption toOption(FlightOfferSnapshot offer) {
        return new FlightOption(
                offer.flightId(),
                offer.airline(),
                offer.airlineCode(),
                offer.departureTime(),
                offer.arrivalTime(),
                offer.duration(),
                offer.stops(),
                offer.totalBeforeCoupon(),
                offer.grandTotal(),
                offer.pricePerAdult(),
                offer.seatsLeft());
    }

    private BigDecimal toAmount(Double raw) {
        return raw == null ? null : BigDecimal.valueOf(raw).setScale(2, RoundingMode.HALF_UP);
    }

    /** Money is normalised to 2dp HALF_UP; anything unparseable becomes null, never zero. */
    private BigDecimal toAmount(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        try {
            return new BigDecimal(raw.trim().replace(",", "")).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private int defaultIfNull(Integer value, int fallback) {
        return value == null ? fallback : value;
    }
}
