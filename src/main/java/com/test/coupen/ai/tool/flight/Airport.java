package com.test.coupen.ai.tool.flight;

/**
 * A resolved airport.
 *
 * @param iataCode 3-letter IATA code, e.g. {@code DEL}
 * @param cityName city label, e.g. {@code Delhi}
 * @param label    the raw provider label, e.g. {@code "Delhi, IN - Indira Gandhi Intl (DEL)"}.
 *                 This is the exact string
 *                 {@link com.test.coupen.service.FlightService#getData} expects — it parses the
 *                 IATA code out of the parentheses, the city out of the text before the first
 *                 comma, and detects a domestic sector via the {@code ", IN - "} marker. Never
 *                 reconstruct it by hand; always pass the provider label through verbatim.
 */
public record Airport(String iataCode, String cityName, String label) {
}
