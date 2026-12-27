package com.test.coupen.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Instant;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DisplayTextTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            01:40 hrs (Non stop) | 1 hr 40 min, non-stop
            02:00 hrs (Non stop) | 2 hr, non-stop
            00:55 hrs (Non stop) | 55 min, non-stop
            07:05 hrs (1 stop)   | 7 hr 5 min, 1 stop
            12:30 hrs (2 stops)  | 12 hr 30 min, 2 stops
            1 hr 40 min, non-stop | 1 hr 40 min, non-stop
            """)
    void flightTime(String supplied, String shown) {
        assertEquals(shown, DisplayText.flightTime(supplied));
    }

    @Test
    void moment_isInIndia() {
        assertEquals("28 Dec 2026, 9:30 am", DisplayText.moment(Instant.parse("2026-12-28T04:00:00Z")));
        assertEquals("1 Jan 2027, 12:05 am", DisplayText.moment(Instant.parse("2026-12-31T18:35:00Z")));
        assertEquals("27 Sep 2026, 3:45 pm", DisplayText.moment(Instant.parse("2026-09-27T10:15:00Z")));
    }

    @Test
    void month_inWords() {
        assertEquals("January 2027", DisplayText.month("2027-01"));
    }

    @Test
    void city_dropsTheCountryAndAirport() {
        assertEquals("Mumbai", DisplayText.city("Mumbai, IN - Chatrapati Shivaji Airport (BOM)"));
        assertEquals("Mumbai", DisplayText.city("Mumbai"));
        assertNull(DisplayText.city(null));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "31/02/2026", "24122026", "tomorrow"})
    void ticketDate_unreadable_isNullSoTheTicketIsStillMade(String date) {
        assertNull(DisplayText.ticketDate(date));
    }

    @Test
    void arrivalDate_afterMidnight_isTheNextDay() {
        LocalDate day = LocalDate.of(2026, 12, 31);
        assertEquals(day, DisplayText.arrivalDate(day, "19:35", "21:05"));
        assertEquals(LocalDate.of(2027, 1, 1), DisplayText.arrivalDate(day, "23:10", "00:50"));
        assertEquals(day, DisplayText.arrivalDate(day, "19:35", ""));
        assertEquals(day, DisplayText.arrivalDate(day, null, null));
    }
}
