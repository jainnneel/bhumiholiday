package com.test.coupen.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** The website has the same cases in its own check (phoneDigits in enquiry.js). */
class PhoneNumberParserTest {

    @ParameterizedTest
    @CsvSource({
            "9876543210,        919876543210",
            "98765 43210,       919876543210",
            "09876543210,       919876543210",
            "+91 98765-43210,   919876543210",
            "919876543210,      919876543210",
            "0091 9876543210,   919876543210",
            "+971 50 123 4567,  971501234567",
            "0044 7911 123456,  447911123456",
            "+1 (415) 555-0123, 14155550123",
    })
    void understood(String typed, String expected) {
        assertEquals(Optional.of(expected), PhoneNumberParser.parse(typed));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "12345", "1234567890", "987654321", "98765432101", "+91 98765", "+91 1234567890",
            "971501234567", "call me", "9876543210 or 9876543211", "+0 12345678", "+12345678901234567"})
    void refused(String typed) {
        assertEquals(Optional.empty(), PhoneNumberParser.parse(typed));
    }
}
