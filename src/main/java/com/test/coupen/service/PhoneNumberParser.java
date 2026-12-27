package com.test.coupen.service;

import java.util.Optional;

/** Turns what people type into the form WhatsApp links need. The website checks the same rules. */
public final class PhoneNumberParser {

    private static final String INDIAN_MOBILE = "[6-9]\\d{9}";

    private PhoneNumberParser() {
    }

    /**
     * Digits with the country code first: "919876543210" for "98765 43210", "098765 43210" or
     * "+91 98765-43210". Other countries need "+" or "00" in front, because without it nobody can
     * tell which country is meant. Empty when the number cannot be right.
     */
    public static Optional<String> parse(String typed) {
        if (typed == null || !typed.matches("[+\\d\\s().-]*")) {
            return Optional.empty();
        }
        String digits = typed.replaceAll("\\D", "");
        if (digits.matches(INDIAN_MOBILE)) {
            return Optional.of("91" + digits);
        }
        if (digits.matches("0" + INDIAN_MOBILE)) {
            return Optional.of("91" + digits.substring(1));
        }
        if (digits.matches("91" + INDIAN_MOBILE)) {
            return Optional.of(digits);
        }
        boolean withCountryCode = typed.trim().startsWith("+") || digits.startsWith("00");
        String international = digits.startsWith("00") ? digits.substring(2) : digits;
        // 91… reaching this line is an Indian number with a digit missing or too many.
        if (withCountryCode && !international.startsWith("91") && international.matches("[1-9]\\d{7,14}")) {
            return Optional.of(international);
        }
        return international.matches("91" + INDIAN_MOBILE) ? Optional.of(international) : Optional.empty();
    }
}
