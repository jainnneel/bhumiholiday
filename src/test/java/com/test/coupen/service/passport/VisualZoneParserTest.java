package com.test.coupen.service.passport;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VisualZoneParserTest {

    private final VisualZoneParser parser = new VisualZoneParser();

    @Test
    @DisplayName("reads printed fields laid out beneath their captions")
    void readsFieldsBelowLabels() {
        String page = """
                Place of Birth
                GURGAON, HARYANA
                Place of Issue
                DELHI
                Date of Issue
                08/01/2024
                Date of Expiry
                07/01/2029
                """;

        VisualZoneParser.VisualZoneData data = parser.parse(page);

        assertEquals("GURGAON, HARYANA", data.placeOfBirth());
        assertEquals("DELHI", data.placeOfIssue());
        assertEquals(LocalDate.of(2024, 1, 8), data.dateOfIssue());
    }

    @Test
    @DisplayName("reads printed fields laid out beside their captions")
    void readsFieldsBesideLabels() {
        String page = """
                Place of Birth: GURGAON, HARYANA
                Place of Issue: DELHI
                Date of Issue: 08/01/2024
                """;

        VisualZoneParser.VisualZoneData data = parser.parse(page);

        assertEquals("GURGAON, HARYANA", data.placeOfBirth());
        assertEquals("DELHI", data.placeOfIssue());
        assertEquals(LocalDate.of(2024, 1, 8), data.dateOfIssue());
    }

    @Test
    @DisplayName("keeps the place when it shares a row with the issue date")
    void separatesPlaceFromAdjacentDate() {
        // Indian passports print these two fields side by side, so OCR returns them as one line.
        String page = """
                Place of Issue          Date of Issue
                DELHI                   08/01/2024
                """;

        VisualZoneParser.VisualZoneData data = parser.parse(page);

        assertEquals("DELHI", data.placeOfIssue());
        assertEquals(LocalDate.of(2024, 1, 8), data.dateOfIssue());
    }

    @Test
    @DisplayName("does not read the expiry date as the issue date")
    void doesNotConfuseIssueWithExpiry() {
        String page = """
                Date of Issue
                08/01/2024
                Date of Expiry
                07/01/2029
                """;

        assertEquals(LocalDate.of(2024, 1, 8), parser.parse(page).dateOfIssue());
    }

    @Test
    @DisplayName("skips the native-script half of a bilingual caption")
    void skipsNativeScriptCaption() {
        String page = """
                Place of Birth / जन्म स्थान
                GURGAON, HARYANA
                """;

        assertEquals("GURGAON, HARYANA", parser.parse(page).placeOfBirth());
    }

    @Test
    @DisplayName("does not mistake the following caption for a value")
    void doesNotReturnAdjacentLabelAsValue() {
        String page = """
                Place of Birth
                Date of Issue
                08/01/2024
                """;

        assertNull(parser.parse(page).placeOfBirth());
    }

    @Test
    @DisplayName("reports every field it could not read")
    void warnsAboutUnreadableFields() {
        VisualZoneParser.VisualZoneData data = parser.parse("REPUBLIC OF INDIA");

        assertNull(data.placeOfBirth());
        assertNull(data.placeOfIssue());
        assertNull(data.dateOfIssue());
        assertEquals(3, data.warnings().size());
    }

    @Test
    @DisplayName("ignores a date-shaped run of OCR noise")
    void ignoresImpossibleDate() {
        String page = """
                Date of Issue
                45/99/2024
                """;

        assertNull(parser.parse(page).dateOfIssue());
    }

    @Test
    @DisplayName("discards mixed-case OCR noise rather than offering it as a value")
    void discardsMixedCaseNoise() {
        // What an English-only OCR pass tends to make of a Devanagari caption.
        String page = """
                Place of Birth
                sIna wr feen
                """;

        assertNull(parser.parse(page).placeOfBirth());
    }

    @Test
    @DisplayName("reads the printed passport number")
    void readsPrintedPassportNumber() {
        String page = """
                Type    Country Code    Passport No.
                P       IND             B9402031
                """;

        assertEquals("B9402031", parser.parse(page).documentNumber());
    }

    @Test
    @DisplayName("ignores the superseded number on the back page")
    void ignoresOldPassportNumber() {
        // Verbatim from a real back page. "Old Passport No." contains the same label.
        String page = """
                Old Passport No. with Date and Place of Issue :
                $0969962 08/06/2018 DELHI
                """;

        assertNull(parser.parse(page).documentNumber());
    }

    @Test
    @DisplayName("prefers the current number when both appear on the page")
    void prefersCurrentNumberOverOld() {
        String page = """
                Old Passport No. with Date and Place of Issue :
                S0969962 08/06/2018 DELHI
                Passport No.
                B9402031
                """;

        assertEquals("B9402031", parser.parse(page).documentNumber());
    }

    @Test
    @DisplayName("does not read a date as a passport number")
    void doesNotReadDateAsNumber() {
        String page = """
                Passport No.
                08/01/2024
                """;

        assertNull(parser.parse(page).documentNumber());
    }

    @Test
    @DisplayName("tolerates empty input")
    void toleratesEmptyInput() {
        assertTrue(parser.parse("").warnings().size() == 3);
        assertTrue(parser.parse(null).warnings().size() == 3);
    }
}
