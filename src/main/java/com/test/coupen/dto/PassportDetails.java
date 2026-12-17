package com.test.coupen.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDate;

/**
 * The extracted passport fields.
 *
 * <p>Dates are ISO-8601 on the wire rather than the {@code DD/MM/YYYY} shown on the document.
 * A passport read in one locale and consumed in another cannot afford an ambiguous
 * {@code 01/07/2017}, so the API is unambiguous and presentation is left to the client.</p>
 *
 * <p>Fields sourced from the machine-readable zone are check-digit verified; {@code placeOfBirth},
 * {@code placeOfIssue} and {@code dateOfIssue} are printed-page reads with no such guarantee.
 * {@link PassportParseResponse#fieldChecks()} says which is which.</p>
 */
public record PassportDetails(

        /* ── Machine-readable zone: verifiable ── */
        String passportNumber,
        String type,
        String countryCode,
        String nationalityCode,
        String nationality,
        String surname,
        String givenNames,
        String sex,

        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate dateOfBirth,

        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate dateOfExpiry,

        /** Optional MRZ field; Indian passports carry the file number here. */
        String fileNumber,

        /* ── Printed page only: best-effort ── */
        String placeOfBirth,
        String placeOfIssue,

        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate dateOfIssue,

        /**
         * Whether the document is out of date as at the parse.
         * Null when the expiry could not be read.
         */
        Boolean expired) {
}
