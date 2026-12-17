package com.test.coupen.dto;

import java.util.List;
import java.util.Map;

/**
 * The outcome of a parse, with the evidence behind it.
 *
 * <p>{@code fieldChecks} is the part that matters operationally: it reports, field by field,
 * whether the ICAO check digit reconciled. A caller should gate on that rather than on the
 * presence of a value, since a misread passport number is still a populated string.</p>
 */
public record PassportParseResponse(
        Status status,
        PassportDetails details,
        Map<String, Boolean> fieldChecks,
        List<String> warnings,
        Mrz mrz) {

    public enum Status {

        /** Every check digit reconciled; the machine-readable fields can be trusted. */
        VERIFIED,

        /** The zone was read but at least one check digit failed — confirm before use. */
        PARTIAL,

        /** No machine-readable zone could be found in the submitted text. */
        FAILED
    }

    /** The normalised zone the result was derived from, echoed back so a parse can be audited. */
    public record Mrz(String line1, String line2) {
    }

    public static PassportParseResponse failed(List<String> warnings) {
        return new PassportParseResponse(Status.FAILED, null, Map.of(), warnings, null);
    }
}
