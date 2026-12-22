package com.test.coupen.service;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PdfGeneratorServiceTest {

    @Test
    void generatedAtLabel_utcInstant_isPrintedInIndianTime() {
        assertEquals("19 Dec 2026 23:54 IST", PdfGeneratorService.generatedAtLabel(Instant.parse("2026-12-19T18:24:00Z")));
    }

    @Test
    void generatedAtLabel_lateUtcEvening_rollsOverToNextIndianDay() {
        assertEquals("20 Dec 2026 00:30 IST", PdfGeneratorService.generatedAtLabel(Instant.parse("2026-12-19T19:00:00Z")));
    }
}
