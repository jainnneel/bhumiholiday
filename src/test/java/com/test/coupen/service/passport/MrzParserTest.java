package com.test.coupen.service.passport;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MrzParserTest {

    /**
     * The ICAO 9303 TD3 specimen. Its check digits are published with the standard, so parsing it
     * exercises the field offsets against a fixture that was not produced by this code.
     */
    private static final String SPEC_LINE_1 = "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<";
    private static final String SPEC_LINE_2 = "L898902C36UTO7408122F1204159ZE184226B<<<<<10";

    /** An Indian passport in the shape the feature was built for, with digits computed to match. */
    private static final String IND_LINE_1 = "P<INDTANDON<<SHIVAY" + "<".repeat(25);
    private static final String IND_LINE_2 = "B9402031<8IND1707018M2901075<<<<<<<<<<<<<<08";

    /** Line two exactly as the browser pipeline recognised it from a real passport scan. */
    private static final String REAL_LINE_2 = "AL409629<1IND8712013F35120782076289686925<24";

    private final MrzParser parser = new MrzParser();

    @Test
    @DisplayName("parses the ICAO specimen and verifies every check digit")
    void parsesIcaoSpecimen() {
        MrzData data = parser.parse(SPEC_LINE_1, SPEC_LINE_2);

        assertEquals("P", data.documentCode());
        assertEquals("UTO", data.issuingState());
        assertEquals("ERIKSSON", data.surname());
        assertEquals("ANNA MARIA", data.givenNames());
        assertEquals("L898902C3", data.documentNumber());
        assertEquals("UTO", data.nationalityCode());
        assertEquals(LocalDate.of(1974, 8, 12), data.dateOfBirth());
        assertEquals("F", data.sex());
        assertEquals(LocalDate.of(2012, 4, 15), data.dateOfExpiry());
        assertEquals("ZE184226B", data.personalNumber());
        assertTrue(data.fullyVerified(), () -> "unexpected failures: " + data.warnings());
    }

    @Test
    @DisplayName("extracts every machine-readable field from an Indian passport")
    void parsesIndianPassport() {
        MrzData data = parser.parse(IND_LINE_1, IND_LINE_2);

        assertEquals("P", data.documentCode());
        assertEquals("IND", data.issuingState());
        assertEquals("TANDON", data.surname());
        assertEquals("SHIVAY", data.givenNames());
        assertEquals("B9402031", data.documentNumber());
        assertEquals("M", data.sex());
        assertEquals(LocalDate.of(2017, 7, 1), data.dateOfBirth());
        assertEquals(LocalDate.of(2029, 1, 7), data.dateOfExpiry());
        assertTrue(data.fullyVerified(), () -> "unexpected failures: " + data.warnings());
    }

    @Test
    @DisplayName("strips the filler padding out of the document number")
    void stripsFillerFromDocumentNumber() {
        // Indian numbers are eight characters and the ninth slot is padded.
        assertEquals("B9402031", parser.parse(IND_LINE_1, IND_LINE_2).documentNumber());
    }

    @Test
    @DisplayName("flags the field whose check digit fails instead of the whole document")
    void flagsOnlyTheFailedField() {
        // Last digit of the document number altered; every other field is untouched.
        String tampered = "B9402032<8IND1707018M2901075<<<<<<<<<<<<<<08";

        MrzData data = parser.parse(IND_LINE_1, tampered);

        assertFalse(data.checks().get(MrzData.CHECK_DOCUMENT_NUMBER));
        assertTrue(data.checks().get(MrzData.CHECK_DATE_OF_BIRTH));
        assertTrue(data.checks().get(MrzData.CHECK_DATE_OF_EXPIRY));
        assertFalse(data.fullyVerified());
        assertTrue(data.warnings().stream().anyMatch(w -> w.contains("documentNumber")));
    }

    @Test
    @DisplayName("recovers letter-for-digit OCR confusion inside date fields")
    void correctsOcrConfusionInDates() {
        // A typical OCR-B misread: zeroes in the dates come back as the letter O.
        String misread = "B9402031<8IND17O7O18M29O1O75<<<<<<<<<<<<<<08";

        MrzData data = parser.parse(IND_LINE_1, misread);

        assertEquals(LocalDate.of(2017, 7, 1), data.dateOfBirth());
        assertEquals(LocalDate.of(2029, 1, 7), data.dateOfExpiry());
        assertTrue(data.fullyVerified(),
                () -> "positional correction should restore the digits: " + data.warnings());
    }

    @Test
    @DisplayName("reads a two-digit birth year that has already come round again as the last century")
    void resolvesBirthYearCentury() {
        // 62 would be a birth date in the future if read as 2062.
        String line2 = withDates("620514", "300101");

        MrzData data = parser.parse(IND_LINE_1, line2);

        assertEquals(1962, data.dateOfBirth().getYear());
    }

    @Test
    @DisplayName("reads a near-future two-digit expiry year as this century")
    void resolvesExpiryYearCentury() {
        MrzData data = parser.parse(IND_LINE_1, IND_LINE_2);

        assertEquals(2029, data.dateOfExpiry().getYear());
    }

    @Test
    @DisplayName("reports an impossible date rather than rounding it to a real one")
    void rejectsImpossibleDate() {
        // 31 February: the default SMART resolver would quietly yield the 28th.
        String line2 = withDates("170231", "290107");

        MrzData data = parser.parse(IND_LINE_1, line2);

        assertNull(data.dateOfBirth());
        assertTrue(data.warnings().stream().anyMatch(w -> w.contains("not a real date")));
    }

    @Test
    @DisplayName("handles a surname with no given names")
    void handlesMissingGivenNames() {
        MrzData data = parser.parse("P<INDTANDON" + "<".repeat(33), IND_LINE_2);

        assertEquals("TANDON", data.surname());
        assertEquals("", data.givenNames());
    }

    @Test
    @DisplayName("collapses the filler between multiple given names into single spaces")
    void joinsMultipleGivenNames() {
        MrzData data = parser.parse(SPEC_LINE_1, SPEC_LINE_2);

        assertEquals("ANNA MARIA", data.givenNames());
    }

    @Test
    @DisplayName("warns when the document is not a passport")
    void warnsOnNonPassportDocumentCode() {
        MrzData data = parser.parse("I<INDTANDON<<SHIVAY" + "<".repeat(25), IND_LINE_2);

        assertTrue(data.warnings().stream().anyMatch(w -> w.contains("may not be a passport")));
    }

    @Test
    @DisplayName("finds the zone at the foot of a full-page OCR dump")
    void locatesMrzWithinPageText() {
        String page = """
                REPUBLIC OF INDIA
                Surname / उपनाम
                TANDON
                Given Name(s)
                SHIVAY
                %s
                %s
                """.formatted(IND_LINE_1, IND_LINE_2);

        Optional<MrzData> data = parser.parseFromRawText(page);

        assertTrue(data.isPresent());
        assertEquals("B9402031", data.get().documentNumber());
        assertTrue(data.get().fullyVerified());
    }

    @Test
    @DisplayName("returns empty when the text contains no machine-readable zone")
    void returnsEmptyWhenNoMrzPresent() {
        assertTrue(parser.parseFromRawText("REPUBLIC OF INDIA\nTANDON\nSHIVAY").isEmpty());
    }

    @Test
    @DisplayName("rejoins a line two that recognition split across two text lines")
    void rejoinsSplitLineTwo() {
        // Verbatim from a failing scan: line two came back broken after the fourth character,
        // and the 40-character remainder is itself long enough and digit-dense enough to look
        // like a whole line — so taking it alone would shift every field past the break.
        String page = """
                ST 0 Ee of Birth RR ai
                , GURGAON, HAR YANA NA Sone SRL
                ki 08/01/2024 07/01/2029
                P<INDTANDON<<SHIVA Li Ay
                B940
                2031<8IND1707018M2901 0752078990697223<84
                AKSHAY TANDON LL
                WER A / File No oT
                PL2078990697223
                """;

        Optional<MrzData> parsed = parser.parseFromRawText(page);

        assertTrue(parsed.isPresent(), "the split zone should be reassembled");
        MrzData data = parsed.get();
        assertEquals("B9402031", data.documentNumber());
        assertEquals("TANDON", data.surname());
        assertEquals(LocalDate.of(2017, 7, 1), data.dateOfBirth());
        assertEquals(LocalDate.of(2029, 1, 7), data.dateOfExpiry());
        assertEquals("2078990697223", data.personalNumber());
        assertTrue(data.fullyVerified(),
                () -> "reassembly must reconcile, not merely parse: " + data.warnings());
    }

    @Test
    @DisplayName("does not assemble a machine-readable line out of ordinary printed text")
    void doesNotAssembleZoneFromPrintedText() {
        // Digit-heavy lines that must not be joined into something resembling a zone.
        String page = """
                PRASHANT VIHAR,ROHINI Lo
                PIN:110085,DELHI INDIA w=
                $0969962 08/06/2018 DELHI DI:
                WER A / File No oT
                PL2078990697223
                """;

        assertTrue(parser.parseFromRawText(page).isEmpty());
    }

    @Test
    @DisplayName("rejects a zone that is not TD3")
    void rejectsNonTd3Input() {
        assertThrows(IllegalArgumentException.class, () -> parser.parse("P<IND", "B940"));
    }

    /*
     * The cases below are the verbatim output of the browser pipeline reading a real Indian
     * passport, rather than hand-written fixtures. They are what the chevron actually degrades
     * to in practice.
     */

    @Test
    @DisplayName("restores the chevron filler that recognition returned as a run of letters")
    void restoresMisreadChevronFiller() {
        String misread = "P<INDGOEL<KSWATIKLLLLLLLLLLLLLLLLLLLLLLLLLLL";

        MrzData data = parser.parse(misread, REAL_LINE_2);

        // The separator is recovered, so the surname no longer swallows the given name.
        assertEquals("GOEL", data.surname());
        assertTrue(data.givenNames().startsWith("SWATI"),
                () -> "given names were '" + data.givenNames() + "'");
    }

    @Test
    @DisplayName("verifies every check digit on a line two read from a real scan")
    void verifiesRealScanLineTwo() {
        MrzData data = parser.parse("P<INDGOEL<KSWATIKLLLLLLLLLLLLLLLLLLLLLLLLLLL", REAL_LINE_2);

        assertTrue(data.fullyVerified(), () -> "unexpected failures: " + data.warnings());
        assertEquals("AL409629", data.documentNumber());
        assertEquals("IND", data.nationalityCode());
        assertEquals("F", data.sex());
    }

    @Test
    @DisplayName("accepts a truncated line one so a clean line two is not thrown away")
    void acceptsTruncatedLineOne() {
        // Verbatim: recognition dropped most of the filler, returning 19 characters instead of
        // 44. Every field that matters lives on line two, so the scan is still worth keeping.
        MrzData data = parser.parse("P<INDGOEL<<SWATITLL", REAL_LINE_2);

        assertEquals("GOEL", data.surname());
        assertTrue(data.fullyVerified(), () -> "unexpected failures: " + data.warnings());
        assertEquals(LocalDate.of(1987, 12, 1), data.dateOfBirth());
    }

    @Test
    @DisplayName("leaves a name genuinely ending in a chevron lookalike untouched")
    void doesNotTruncateNamesEndingInLookalikes() {
        // DEEPAK and ANIL end in exactly the letters a stray chevron is mistaken for. Stripping
        // them would silently corrupt the traveller's name, so the repair must not reach here.
        MrzData data = parser.parse("P<INDANIL<<DEEPAK" + "<".repeat(27), REAL_LINE_2);

        assertEquals("ANIL", data.surname());
        assertEquals("DEEPAK", data.givenNames());
    }

    @Test
    @DisplayName("splits the name when half the separator was read as a letter")
    void splitsNameWhenSeparatorPartlyMisread() {
        // Verbatim from a sideways phone scan: JAIN<< came back as JAINS<, and the padding as
        // a mix of chevrons and Ls. Without the fallback split every name lands in the surname.
        MrzData data = parser.parse(
                "P<INDJAINS<NEELKUMAR<MAHESHKUMAR<<<<<<<<LLLL",
                "V1495748<1IND0010171M31091332065594607221<94");

        assertEquals("JAINS", data.surname());
        assertEquals("NEELKUMAR MAHESHKUMAR", data.givenNames());
    }

    @Test
    @DisplayName("verifies a line two read from a sideways phone scan")
    void verifiesRotatedScanLineTwo() {
        MrzData data = parser.parse(
                "P<INDJAINS<NEELKUMAR<MAHESHKUMAR<<<<<<<<LLLL",
                "V1495748<1IND0010171M31091332065594607221<94");

        assertTrue(data.fullyVerified(), () -> "unexpected failures: " + data.warnings());
        assertEquals("V1495748", data.documentNumber());
        assertEquals(LocalDate.of(2000, 10, 17), data.dateOfBirth());
        assertEquals(LocalDate.of(2031, 9, 13), data.dateOfExpiry());
    }

    @Test
    @DisplayName("realigns a line one that lost its leading document code")
    void realignsLineOneMissingDocumentCode() {
        // Verbatim from a scan where the P at the margin was dropped. Every field on line one
        // then sits one column left, and the surname reads ANDON.
        MrzData data = parser.parse(
                "<INDTANDON<<SHIVACCLLLLLLLLLLLLLLLLLLLRLS",
                "B9402031<8IND1707018M29010752078990697223<84");

        assertEquals("P", data.documentCode());
        assertEquals("IND", data.issuingState());
        assertEquals("TANDON", data.surname());
        assertTrue(data.givenNames().startsWith("SHIVA"),
                () -> "given names were '" + data.givenNames() + "'");
        assertTrue(data.warnings().stream().noneMatch(w -> w.contains("may not be a passport")));
    }

    @Test
    @DisplayName("realigns a line one that gained a leading character")
    void realignsLineOneWithExtraLeadingCharacter() {
        MrzData data = parser.parse(
                "XP<INDTANDON<<SHIVAY" + "<".repeat(24),
                "B9402031<8IND1707018M29010752078990697223<84");

        assertEquals("IND", data.issuingState());
        assertEquals("TANDON", data.surname());
        assertEquals("SHIVAY", data.givenNames());
    }

    @Test
    @DisplayName("leaves an already-aligned line one alone")
    void leavesAlignedLineOneAlone() {
        MrzData data = parser.parse(IND_LINE_1, IND_LINE_2);

        assertEquals("P", data.documentCode());
        assertEquals("TANDON", data.surname());
        assertEquals("SHIVAY", data.givenNames());
    }

    @Test
    @DisplayName("does not realign on a state code that appears inside the name")
    void doesNotRealignOnStateCodeInsideName() {
        // INDRA contains IND, but the real code is already in its columns and is found first.
        MrzData data = parser.parse("P<INDINDRA<<SHIVAY" + "<".repeat(26), IND_LINE_2);

        assertEquals("IND", data.issuingState());
        assertEquals("INDRA", data.surname());
    }

    @Test
    @DisplayName("does not invent a separator when the filler read correctly")
    void leavesCorrectlyReadSeparatorAlone() {
        // A given name starting with K, with clean filler: the K must survive.
        MrzData data = parser.parse("P<INDSHARMA<<KIRAN" + "<".repeat(26), REAL_LINE_2);

        assertEquals("SHARMA", data.surname());
        assertEquals("KIRAN", data.givenNames());
    }

    /** Rebuilds line two with different dates, recomputing the digits so the fixture stays valid. */
    private static String withDates(String birth, String expiry) {
        String head = "B9402031<8IND";
        String personal = "<".repeat(14);
        String body = head
                + birth + MrzCheckDigit.compute(birth)
                + "M"
                + expiry + MrzCheckDigit.compute(expiry)
                + personal + "0";
        return body + MrzCheckDigit.compute(
                body.substring(0, 10) + body.substring(13, 20) + body.substring(21, 43));
    }
}
