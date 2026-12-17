package com.test.coupen.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class FlightSearchValidatorTest {

    private static final String AMD = "Ahmedabad, IN - Sardar Vallabh Bhai Patel (AMD)";
    private static final String BOM = "Mumbai, IN - Chatrapati Shivaji Airport (BOM)";

    /** 18 Dec 2026 00:30 IST, which is still 17 Dec in UTC. */
    private static final Clock JUST_AFTER_MIDNIGHT_IST =
            Clock.fixed(Instant.parse("2026-12-17T19:00:00Z"), FlightSearchValidator.INDIA);

    @Test
    void validate_validSearch_passes() {
        assertDoesNotThrow(() -> validate(AMD, BOM, "2026-12-24", 1, 0, 0));
    }

    @Test
    void validate_todayInIndia_passesEvenThoughUtcIsStillYesterday() {
        assertDoesNotThrow(() -> validate(AMD, BOM, "2026-12-18", 1, 0, 0));
    }

    @Test
    void validate_sameAirport_rejected() {
        assertReason("Departure and destination airports must be different.",
                AMD, AMD, "2026-12-24", 1, 0, 0);
    }

    @Test
    void validate_pastDate_rejected() {
        assertReason("Travel date cannot be in the past.", AMD, BOM, "2026-12-17", 1, 0, 0);
    }

    @Test
    void validate_impossibleDate_rejectedNotRolledOver() {
        assertReason("Please choose a valid travel date (YYYY-MM-DD).", AMD, BOM, "2026-13-45", 1, 0, 0);
        assertReason("Please choose a valid travel date (YYYY-MM-DD).", AMD, BOM, "2027-02-30", 1, 0, 0);
    }

    @Test
    void validate_nonDate_rejected() {
        assertReason("Please choose a valid travel date (YYYY-MM-DD).", AMD, BOM, "abc", 1, 0, 0);
        assertReason("Please choose a valid travel date (YYYY-MM-DD).", AMD, BOM, null, 1, 0, 0);
    }

    @Test
    void validate_labelWithoutCode_rejected() {
        assertReason("Please choose a valid departure airport from the list.", "Ahmedabad", BOM, "2026-12-24", 1, 0, 0);
        assertReason("Please choose a valid destination airport from the list.", AMD, "XYZ", "2026-12-24", 1, 0, 0);
        assertReason("Please choose a valid departure airport from the list.", null, BOM, "2026-12-24", 1, 0, 0);
    }

    @Test
    void validate_passengerCountsOutOfRange_rejected() {
        assertReason("Adults must be between 1 and 9.", AMD, BOM, "2026-12-24", 0, 0, 0);
        assertReason("Adults must be between 1 and 9.", AMD, BOM, "2026-12-24", 10, 0, 0);
        assertReason("Children must be between 0 and 9.", AMD, BOM, "2026-12-24", 1, -1, 0);
        assertReason("Infants must be between 0 and 9.", AMD, BOM, "2026-12-24", 1, 0, -5);
    }

    private static void validate(String from, String to, String date, int adults, int children, int infants) {
        FlightSearchValidator.validate(from, to, date, adults, children, infants, JUST_AFTER_MIDNIGHT_IST);
    }

    private static void assertReason(String expected, String from, String to, String date,
                                     int adults, int children, int infants) {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> validate(from, to, date, adults, children, infants));
        assertEquals(expected, ex.getMessage());
    }
}
