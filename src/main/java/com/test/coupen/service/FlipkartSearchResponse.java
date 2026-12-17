package com.test.coupen.service;

import java.util.List;

/**
 * Raw payload of the Flipkart Travel flight-search endpoint
 * ({@code /node/flight/search?responseType=jsonV3}).
 *
 * <p>This supplier returns the <em>same itinerary shape</em> the legacy Cleartrip v2 search
 * returned, so each card deserialises straight into {@link Root} — no field-by-field
 * translation is needed. {@link FlipkartResponseAdapter} only normalises the handful of
 * representational differences (sector-key spelling, arrival-date format) so that everything
 * downstream of {@code FlightService} keeps seeing exactly the values it sees today.</p>
 *
 * <p>Pure data carrier — no business logic here.</p>
 */
class FlipkartSearchResponse {

    /**
     * One inner list per journey; index 0 is the outbound. For the one-way searches this
     * service issues there is exactly one. Absent on error payloads, so callers must
     * null-check rather than assume a list is present.
     */
    public List<List<Root>> cards;

    /** {@code "error"} on a rejected search (e.g. unknown airport code); absent on success. */
    public String status;

    /** Supplier-side status code that accompanies {@link #status}; absent on success. */
    public Integer statusCode;
}
