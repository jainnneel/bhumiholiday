package com.test.coupen.service.passport;

import com.test.coupen.dto.PassportDetails;
import com.test.coupen.dto.PassportParseRequest;
import com.test.coupen.dto.PassportParseResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PassportExtractionServiceTest {

    private static final String LINE_1 = "P<INDTANDON<<SHIVAY" + "<".repeat(25);
    private static final String LINE_2 = "B9402031<8IND1707018M2901075<<<<<<<<<<<<<<08";

    private static final String PAGE = """
            REPUBLIC OF INDIA
            Type    Country Code    Passport No.
            P       IND             B9402031
            Surname
            TANDON
            Given Name(s)
            SHIVAY
            Nationality     Sex     Date of Birth
            INDIAN          M       01/07/2017
            Place of Birth
            GURGAON, HARYANA
            Place of Issue          Date of Issue
            DELHI                   08/01/2024
            Date of Expiry
            07/01/2029
            %s
            %s
            """.formatted(LINE_1, LINE_2);

    /** As printed above the photograph, where the number appears a second time. */
    private static final String PAGE_WITH_NUMBER = """
            REPUBLIC OF INDIA
            Type    Country Code    Passport No.
            P       IND             B9402031
            Surname
            TANDON
            Place of Birth
            GURGAON, HARYANA
            Place of Issue          Date of Issue
            DELHI                   08/01/2024
            """;

    private final PassportExtractionService service =
            new PassportExtractionService(new MrzParser(), new VisualZoneParser());

    @Test
    @DisplayName("extracts the full field set from a page scan")
    void extractsEveryFieldFromPageScan() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE, null, null));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status());
        PassportDetails details = response.details();

        assertEquals("B9402031", details.passportNumber());
        assertEquals("P", details.type());
        assertEquals("IND", details.countryCode());
        assertEquals("INDIAN", details.nationality());
        assertEquals("TANDON", details.surname());
        assertEquals("SHIVAY", details.givenNames());
        assertEquals("M", details.sex());
        assertEquals(LocalDate.of(2017, 7, 1), details.dateOfBirth());
        assertEquals("GURGAON, HARYANA", details.placeOfBirth());
        assertEquals("DELHI", details.placeOfIssue());
        assertEquals(LocalDate.of(2024, 1, 8), details.dateOfIssue());
        assertEquals(LocalDate.of(2029, 1, 7), details.dateOfExpiry());
    }

    @Test
    @DisplayName("prefers the zone the client isolated over the one in the page text")
    void prefersExplicitMrzLines() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE, LINE_1, LINE_2));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status());
        assertEquals(LINE_2, response.mrz().line2());
    }

    @Test
    @DisplayName("falls back to the page text when the supplied lines are not TD3")
    void fallsBackWhenExplicitLinesAreUnusable() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE, "not", "a zone"));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status());
        assertEquals("B9402031", response.details().passportNumber());
    }

    @Test
    @DisplayName("reports PARTIAL and names the failed field when a check digit does not reconcile")
    void reportsPartialOnCheckDigitFailure() {
        String tampered = "B9402032<8IND1707018M2901075<<<<<<<<<<<<<<08";

        PassportParseResponse response =
                service.extract(new PassportParseRequest(null, LINE_1, tampered));

        assertEquals(PassportParseResponse.Status.PARTIAL, response.status());
        assertFalse(response.fieldChecks().get(MrzData.CHECK_DOCUMENT_NUMBER));
        assertTrue(response.fieldChecks().get(MrzData.CHECK_DATE_OF_BIRTH));
    }

    @Test
    @DisplayName("reports FAILED when the text holds no machine-readable zone")
    void reportsFailedWhenNoMrz() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest("REPUBLIC OF INDIA", null, null));

        assertEquals(PassportParseResponse.Status.FAILED, response.status());
        assertNull(response.details());
        assertFalse(response.warnings().isEmpty());
    }

    @Test
    @DisplayName("rejects a request carrying neither text nor a zone")
    void rejectsEmptyRequest() {
        assertThrows(IllegalArgumentException.class,
                () -> service.extract(new PassportParseRequest(null, null, null)));
    }

    @Test
    @DisplayName("parses the zone alone, leaving the printed-only fields unset")
    void parsesMrzWithoutPageText() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(null, LINE_1, LINE_2));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status());
        assertEquals("B9402031", response.details().passportNumber());
        assertNull(response.details().placeOfBirth());
        assertNull(response.details().dateOfIssue());
    }

    @Test
    @DisplayName("marks an out-of-date passport as expired")
    void marksExpiredPassport() {
        // Expiry 12 April 2015, well in the past.
        String expired = rebuild("170701", "150412");

        PassportParseResponse response =
                service.extract(new PassportParseRequest(null, LINE_1, expired));

        assertEquals(Boolean.TRUE, response.details().expired());
    }

    @Test
    @DisplayName("accepts the five-year validity of a minor's Indian passport without warning")
    void acceptsMinorValidityPeriod() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE, LINE_1, LINE_2));

        assertTrue(response.warnings().stream().noneMatch(w -> w.contains("Validity is")),
                () -> "unexpected warnings: " + response.warnings());
    }

    @Test
    @DisplayName("warns when the printed issue date implies an impossible validity period")
    void warnsOnImplausibleValidityPeriod() {
        // Eight years to the 2029 expiry — neither the five-year nor the ten-year term.
        String page = PAGE.replace("DELHI                   08/01/2024",
                "DELHI                   08/01/2021");

        PassportParseResponse response =
                service.extract(new PassportParseRequest(page, LINE_1, LINE_2));

        assertTrue(response.warnings().stream().anyMatch(w -> w.contains("Validity is")),
                () -> "expected a validity warning, got: " + response.warnings());
    }

    @Test
    @DisplayName("catches a misread the check digits cannot, by comparing the printed number")
    void catchesCheckDigitBlindSpot() {
        // B read as 1. The two differ by exactly ten, and ten times each of the weights 7, 3
        // and 1 is zero modulo ten — so every check digit still reconciles on a wrong number.
        String misread = "19402031<8IND1707018M29010752078990697223<84";

        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE_WITH_NUMBER, LINE_1, misread));

        assertTrue(response.fieldChecks().get(MrzData.CHECK_DOCUMENT_NUMBER),
                "the check digit is expected to pass — that is the point of this case");
        assertEquals(PassportParseResponse.Status.PARTIAL, response.status());
        assertTrue(response.warnings().stream().anyMatch(w -> w.contains("does not match")),
                () -> "warnings: " + response.warnings());
    }

    @Test
    @DisplayName("stays VERIFIED when the printed number agrees with the zone")
    void staysVerifiedWhenNumbersAgree() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(PAGE_WITH_NUMBER, LINE_1, LINE_2));

        assertEquals(PassportParseResponse.Status.VERIFIED, response.status(),
                () -> "warnings: " + response.warnings());
    }

    @Test
    @DisplayName("ignores punctuation when comparing the two passport numbers")
    void ignoresPunctuationWhenComparingNumbers() {
        String page = PAGE_WITH_NUMBER.replace("B9402031", "B940 2031");

        PassportParseResponse response =
                service.extract(new PassportParseRequest(page, LINE_1, LINE_2));

        assertTrue(response.warnings().stream().noneMatch(w -> w.contains("does not match")),
                () -> "warnings: " + response.warnings());
    }

    @Test
    @DisplayName("echoes the normalised zone so a parse can be audited")
    void echoesNormalisedMrz() {
        PassportParseResponse response =
                service.extract(new PassportParseRequest(null, LINE_1, LINE_2));

        assertNotNull(response.mrz());
        assertEquals(LINE_1, response.mrz().line1());
        assertEquals(LINE_2, response.mrz().line2());
    }

    /** Rebuilds line two around new dates, recomputing every affected digit. */
    private static String rebuild(String birth, String expiry) {
        String body = "B9402031<8IND"
                + birth + MrzCheckDigit.compute(birth)
                + "M"
                + expiry + MrzCheckDigit.compute(expiry)
                + "<".repeat(14) + "0";
        return body + MrzCheckDigit.compute(
                body.substring(0, 10) + body.substring(13, 20) + body.substring(21, 43));
    }
}
