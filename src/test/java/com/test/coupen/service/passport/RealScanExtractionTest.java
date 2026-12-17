package com.test.coupen.service.passport;

import com.test.coupen.dto.PassportDetails;
import com.test.coupen.dto.PassportParseRequest;
import com.test.coupen.dto.PassportParseResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end against an unedited capture of what the browser actually sent.
 *
 * <p>The fixture is the full page as recognised, noise and all: mangled bilingual captions, the
 * back page's addresses and file numbers, and a machine-readable zone that recognition broke in
 * two after the fourth character. It exists because the hand-written fixtures all passed while
 * this scan failed outright — real OCR output degrades in ways that are not obvious in advance.</p>
 */
class RealScanExtractionTest {

    private final PassportExtractionService service =
            new PassportExtractionService(new MrzParser(), new VisualZoneParser());

    @Test
    @DisplayName("extracts and verifies a passport from a real full-page scan")
    void extractsFromRealScan() throws IOException {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(scan(), null, null));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status(),
                () -> "warnings: " + response.warnings());

        PassportDetails details = response.details();
        assertEquals("B9402031", details.passportNumber());
        assertEquals("P", details.type());
        assertEquals("IND", details.countryCode());
        assertEquals("INDIAN", details.nationality());
        assertEquals("TANDON", details.surname());
        assertEquals("M", details.sex());
        assertEquals(LocalDate.of(2017, 7, 1), details.dateOfBirth());
        assertEquals(LocalDate.of(2029, 1, 7), details.dateOfExpiry());
        assertEquals("2078990697223", details.fileNumber());
        assertEquals(Boolean.FALSE, details.expired());

        // Read from the printed page rather than the zone, and it happens to survive the noise.
        assertEquals(LocalDate.of(2024, 1, 8), details.dateOfIssue());
    }

    @Test
    @DisplayName("recovers the given names far enough to be confirmed by hand")
    void recoversGivenNamesPartially() throws IOException {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(scan(), null, null));

        // Recognition returned "SHIVA Li Ay" for "SHIVAY" followed by filler. The name is
        // reported as read, not silently trimmed to something that merely looks right — it is
        // surfaced unverified and editable, because no check digit covers line one.
        assertNotNull(response.details().givenNames());
        assertTrue(response.details().givenNames().startsWith("SHIVA"),
                () -> "given names were '" + response.details().givenNames() + "'");
    }

    @Test
    @DisplayName("reports the printed fields it could not read instead of inventing them")
    void leavesUnreadablePrintedFieldsEmpty() throws IOException {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(scan(), null, null));

        // The "Place of Birth" caption was mangled past recognition and the value beside "Place
        // of Issue" is noise. Both come back null with a warning, rather than picking up the
        // nearest run of characters.
        assertTrue(response.warnings().stream().anyMatch(w -> w.contains("Place of birth")));
        assertTrue(response.warnings().stream().anyMatch(w -> w.contains("Place of issue")));
    }

    private static String scan() throws IOException {
        try (InputStream in = RealScanExtractionTest.class
                .getResourceAsStream("/passport/split-mrz-scan.txt")) {
            assertNotNull(in, "fixture /passport/split-mrz-scan.txt is missing");
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
