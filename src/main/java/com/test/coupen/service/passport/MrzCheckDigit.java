package com.test.coupen.service.passport;

/**
 * ICAO 9303 check-digit arithmetic.
 *
 * <p>Every critical MRZ field (document number, date of birth, date of expiry) is followed by a
 * check digit derived from the field itself. Recomputing it server-side is what turns OCR output
 * from a guess into a verifiable claim: a mis-read character changes the weighted sum and the
 * field is rejected rather than silently accepted into a booking.</p>
 *
 * <p>The algorithm is a positional weighting of 7, 3, 1 repeating, summed modulo 10.</p>
 */
public final class MrzCheckDigit {

    private static final int[] WEIGHTS = {7, 3, 1};

    private MrzCheckDigit() {
    }

    /**
     * Computes the ICAO 9303 check digit for a field.
     *
     * @throws IllegalArgumentException if the field contains a character outside {@code [A-Z0-9<]}
     */
    public static int compute(String field) {
        int sum = 0;
        for (int i = 0; i < field.length(); i++) {
            sum += characterValue(field.charAt(i)) * WEIGHTS[i % WEIGHTS.length];
        }
        return sum % 10;
    }

    /**
     * Verifies a field against the check digit that follows it in the MRZ.
     *
     * <p>An unused optional field is all-filler and may carry {@code '<'} in place of a digit;
     * ICAO permits this, so it is accepted. Any other non-digit is a failed read, not a pass.</p>
     */
    public static boolean matches(String field, char actualCheckDigit) {
        if (actualCheckDigit == '<') {
            return field.chars().allMatch(c -> c == '<');
        }
        if (actualCheckDigit < '0' || actualCheckDigit > '9') {
            return false;
        }
        return compute(field) == (actualCheckDigit - '0');
    }

    /** Filler is zero, digits are their face value, letters are A=10 through Z=35. */
    static int characterValue(char c) {
        if (c >= '0' && c <= '9') {
            return c - '0';
        }
        if (c >= 'A' && c <= 'Z') {
            return c - 'A' + 10;
        }
        if (c == '<') {
            return 0;
        }
        throw new IllegalArgumentException("Character is not valid in an MRZ field: '" + c + "'");
    }
}
