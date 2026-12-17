package com.test.coupen.service.passport;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Everything the machine-readable zone yields, plus the verdict on each verifiable field.
 *
 * <p>{@code checks} is deliberately carried alongside the values rather than folded into a single
 * boolean. A passport whose expiry verified but whose document number did not is still useful —
 * the caller can accept the trustworthy fields and re-prompt for the one that failed, instead of
 * discarding a good scan wholesale.</p>
 *
 * @param checks per-field check-digit results, keyed by field name
 */
public record MrzData(
        String documentCode,
        String issuingState,
        String surname,
        String givenNames,
        String documentNumber,
        String nationalityCode,
        LocalDate dateOfBirth,
        String sex,
        LocalDate dateOfExpiry,
        String personalNumber,
        Map<String, Boolean> checks,
        List<String> warnings,
        String line1,
        String line2) {

    public static final String CHECK_DOCUMENT_NUMBER = "documentNumber";
    public static final String CHECK_DATE_OF_BIRTH = "dateOfBirth";
    public static final String CHECK_DATE_OF_EXPIRY = "dateOfExpiry";
    public static final String CHECK_PERSONAL_NUMBER = "personalNumber";
    public static final String CHECK_COMPOSITE = "composite";

    /**
     * True when every check digit reconciles.
     *
     * <p>The composite digit covers the other fields collectively, so agreement across all of
     * them is strong evidence the scan was read correctly rather than plausibly.</p>
     */
    public boolean fullyVerified() {
        return checks.values().stream().allMatch(Boolean::booleanValue);
    }
}
