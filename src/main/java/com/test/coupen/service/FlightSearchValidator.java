package com.test.coupen.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Validates the public {@code GET /find/...} search before it reaches the supplier.
 *
 * <p>Without these checks a same-airport search, a past date or an unparseable label
 * surfaced as an HTTP 500 from deep inside {@link FlightService#getData}, and a date such
 * as {@code 2026-13-45} was silently rolled forward by the supplier to 14 Feb 2027.
 * Every failure here is an {@link IllegalArgumentException}, which
 * {@code GlobalExceptionHandler} turns into {@code 400 {"error": "<reason>"}}; the reason
 * is shown to the visitor, so keep it plain.</p>
 *
 * <p>Only the HTTP endpoint uses this. The WhatsApp agent's {@code FlightSearchTool}
 * resolves and validates its own input before calling {@code getData}.</p>
 */
public final class FlightSearchValidator {

    /** Travel dates are Indian calendar dates, whatever the server's time zone. */
    static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    static final int MAX_PASSENGERS_PER_TYPE = 9;

    /**
     * The label format {@code getData} parses: a comma before the airport name and the
     * IATA code in trailing parentheses, e.g. "Mumbai, IN - Chatrapati Shivaji Airport (BOM)".
     */
    private static final Pattern AIRPORT_LABEL = Pattern.compile("^[^,]+,.*\\(([A-Za-z0-9]{3})\\)\\s*$");

    private FlightSearchValidator() {
    }

    public static void validate(String from, String to, String date, int adults, int children, int infants) {
        validate(from, to, date, adults, children, infants, Clock.system(INDIA));
    }

    static void validate(String from, String to, String date, int adults, int children, int infants, Clock clock) {
        String fromCode = airportCode(from, "departure");
        String toCode = airportCode(to, "destination");
        if (fromCode.equalsIgnoreCase(toCode)) {
            throw new IllegalArgumentException("Departure and destination airports must be different.");
        }

        LocalDate travelDate = parseDate(date);
        if (travelDate.isBefore(LocalDate.now(clock.withZone(INDIA)))) {
            throw new IllegalArgumentException("Travel date cannot be in the past.");
        }

        if (adults < 1 || adults > MAX_PASSENGERS_PER_TYPE) {
            throw new IllegalArgumentException("Adults must be between 1 and " + MAX_PASSENGERS_PER_TYPE + ".");
        }
        if (children < 0 || children > MAX_PASSENGERS_PER_TYPE) {
            throw new IllegalArgumentException("Children must be between 0 and " + MAX_PASSENGERS_PER_TYPE + ".");
        }
        if (infants < 0 || infants > MAX_PASSENGERS_PER_TYPE) {
            throw new IllegalArgumentException("Infants must be between 0 and " + MAX_PASSENGERS_PER_TYPE + ".");
        }
    }

    private static String airportCode(String label, String which) {
        Matcher matcher = label == null ? null : AIRPORT_LABEL.matcher(label.trim());
        if (matcher == null || !matcher.matches()) {
            throw new IllegalArgumentException("Please choose a valid " + which + " airport from the list.");
        }
        return matcher.group(1);
    }

    private static LocalDate parseDate(String date) {
        try {
            // ISO_LOCAL_DATE resolves strictly: 2026-13-45 and 2026-02-30 are rejected, not rolled over.
            return LocalDate.parse(date, DateTimeFormatter.ISO_LOCAL_DATE);
        } catch (DateTimeParseException | NullPointerException ex) {
            throw new IllegalArgumentException("Please choose a valid travel date (YYYY-MM-DD).");
        }
    }
}
