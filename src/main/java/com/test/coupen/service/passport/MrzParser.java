package com.test.coupen.service.passport;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Parses an ICAO 9303 TD3 machine-readable zone into typed passport fields.
 *
 * <p>Field offsets are fixed by the standard, which is what makes this deterministic: the same
 * two lines always yield the same result, and every run is reproducible from the audit trail
 * without re-reading the original image.</p>
 *
 * <pre>
 * Line 1  P&lt;INDTANDON&lt;&lt;SHIVAY&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
 *         0      document code        2-4  issuing state     5-43 surname&lt;&lt;given names
 *
 * Line 2  B9402031&lt;4IND1707018M2901077&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;00
 *         0-8    document number      9    check digit       10-12 nationality
 *         13-18  date of birth        19   check digit       20    sex
 *         21-26  date of expiry       27   check digit       28-41 personal number
 *         42     check digit          43   composite check digit
 * </pre>
 */
@Component
public class MrzParser {

    private static final int LINE_LENGTH = MrzTextNormalizer.TD3_LINE_LENGTH;
    /**
     * Strict resolution matters here: under the default SMART style an impossible date such as
     * 30 February is silently pulled back to the 28th, turning a misread scan into a plausible
     * date of birth. Strict rejects it, and the field surfaces as a warning instead.
     */
    private static final DateTimeFormatter YYMMDD = DateTimeFormatter.ofPattern("uuuuMMdd")
            .withResolverStyle(ResolverStyle.STRICT);

    /**
     * A two-digit expiry year this far beyond today is read as the previous century rather than
     * the next. Passports run to ten years, so a long-expired document is far likelier than one
     * issued decades from now.
     */
    private static final int EXPIRY_FUTURE_WINDOW_YEARS = 30;

    /**
     * Parses raw OCR text by first locating the MRZ within it.
     *
     * @return empty when no machine-readable zone could be found in the text
     */
    public Optional<MrzData> parseFromRawText(String rawText) {
        return MrzTextNormalizer.locate(rawText).map(lines -> parse(lines[0], lines[1]));
    }

    /**
     * Parses two MRZ lines that have already been isolated.
     *
     * <p>Lines are normalised and OCR-corrected here rather than by the caller, so a client that
     * isolated the zone itself gets the same treatment as one that handed over the whole page.</p>
     *
     * @throws IllegalArgumentException if either line cannot be read as TD3
     */
    public MrzData parse(String rawLine1, String rawLine2) {
        String stripped1 = MrzTextNormalizer.stripToMrzAlphabet(nonNull(rawLine1, "line1"));
        String stripped2 = MrzTextNormalizer.stripToMrzAlphabet(nonNull(rawLine2, "line2"));

        // Checked before normalisation, which pads to 44 and would otherwise turn any string at
        // all into a well-formed-looking zone. Line one is held to a far looser standard than
        // line two — see the two predicates for why.
        if (!MrzTextNormalizer.isPlausibleLineOne(stripped1)
                || !MrzTextNormalizer.isPlausibleLineTwo(stripped2)) {
            throw new IllegalArgumentException(
                    "Machine-readable zone is not in TD3 format (expected two lines of "
                            + LINE_LENGTH + " characters)");
        }

        // Line two is normalised first: it is the verified line, and its nationality code is
        // what tells line one where its own columns begin.
        String line2 = MrzTextNormalizer.correctLineTwo(stripped2);
        String line1 = MrzTextNormalizer.correctLineOne(
                MrzTextNormalizer.alignLineOne(stripped1, trimFiller(line2.substring(10, 13))));

        List<String> warnings = new ArrayList<>();

        String documentCode = trimFiller(line1.substring(0, 2));
        String issuingState = trimFiller(line1.substring(2, 5));
        String[] name = splitName(line1.substring(5));

        String documentNumber = trimFiller(line2.substring(0, 9));
        char documentNumberCheck = line2.charAt(9);
        String nationalityCode = trimFiller(line2.substring(10, 13));
        String birthField = line2.substring(13, 19);
        char birthCheck = line2.charAt(19);
        String sex = readSex(line2.charAt(20), warnings);
        String expiryField = line2.substring(21, 27);
        char expiryCheck = line2.charAt(27);
        String personalNumber = trimFiller(line2.substring(28, 42));
        char personalNumberCheck = line2.charAt(42);
        char compositeCheck = line2.charAt(43);

        if (!documentCode.startsWith("P")) {
            warnings.add("Document code is '" + documentCode
                    + "' rather than 'P' — this may not be a passport.");
        }

        Map<String, Boolean> checks = new LinkedHashMap<>();
        checks.put(MrzData.CHECK_DOCUMENT_NUMBER,
                safeMatches(line2.substring(0, 9), documentNumberCheck));
        checks.put(MrzData.CHECK_DATE_OF_BIRTH, safeMatches(birthField, birthCheck));
        checks.put(MrzData.CHECK_DATE_OF_EXPIRY, safeMatches(expiryField, expiryCheck));
        checks.put(MrzData.CHECK_PERSONAL_NUMBER,
                safeMatches(line2.substring(28, 42), personalNumberCheck));
        checks.put(MrzData.CHECK_COMPOSITE, safeMatches(compositeField(line2), compositeCheck));

        checks.forEach((field, ok) -> {
            if (!ok) {
                warnings.add("Check digit failed for " + field
                        + " — the value was misread and must be confirmed manually.");
            }
        });

        LocalDate dateOfBirth = parseBirthDate(birthField, warnings);
        LocalDate dateOfExpiry = parseExpiryDate(expiryField, warnings);

        return new MrzData(documentCode, issuingState, name[0], name[1], documentNumber,
                nationalityCode, dateOfBirth, sex, dateOfExpiry, personalNumber,
                Map.copyOf(checks), List.copyOf(warnings), line1, line2);
    }

    /** Positions 0-9, 13-19 and 21-42 feed the composite digit, per ICAO 9303 Part 4. */
    private static String compositeField(String line2) {
        return line2.substring(0, 10) + line2.substring(13, 20) + line2.substring(21, 43);
    }

    /**
     * Wraps check-digit comparison so a character OCR left outside the MRZ alphabet fails the
     * field instead of aborting the whole parse — the other fields are still worth returning.
     */
    private static boolean safeMatches(String field, char checkDigit) {
        try {
            return MrzCheckDigit.matches(field, checkDigit);
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    /**
     * Splits the name field on the double-filler separating surname from given names.
     *
     * @return a two-element array of surname and given names, either of which may be blank
     */
    private static String[] splitName(String nameField) {
        // The trailing padding is dropped first. Searching the padded field finds its "<<"
        // before the real separator whenever the true one was misrecognised, which puts the
        // entire name into the surname and leaves the given names empty.
        String content = nameField.replaceAll("<+$", "");

        int separator = content.indexOf("<<");
        if (separator >= 0) {
            return new String[]{trimFiller(content.substring(0, separator)),
                    trimFiller(content.substring(separator + 2))};
        }

        // The double chevron did not survive recognition — one half of it came back as a
        // letter. The first single chevron is then the best available guess at where the
        // surname ends, and a plausible split is more use than one unbroken run of every name
        // the holder has.
        separator = content.indexOf('<');
        if (separator >= 0) {
            return new String[]{trimFiller(content.substring(0, separator)),
                    trimFiller(content.substring(separator + 1))};
        }
        return new String[]{trimFiller(content), ""};
    }

    private static String readSex(char raw, List<String> warnings) {
        switch (raw) {
            case 'M':
            case 'F':
                return String.valueOf(raw);
            case '<':
                return "X"; // ICAO: unspecified
            default:
                warnings.add("Sex field was misread as '" + raw + "'.");
                return null;
        }
    }

    /** Birth dates are always in the past, so a future two-digit year belongs to the last century. */
    private LocalDate parseBirthDate(String yymmdd, List<String> warnings) {
        return parseDate(yymmdd, LocalDate.now().getYear(), warnings, "date of birth");
    }

    private LocalDate parseExpiryDate(String yymmdd, List<String> warnings) {
        return parseDate(yymmdd, LocalDate.now().getYear() + EXPIRY_FUTURE_WINDOW_YEARS,
                warnings, "date of expiry");
    }

    /**
     * Resolves a two-digit MRZ year against a pivot.
     *
     * <p>ICAO stores only two digits, so the century has to be inferred. Anything landing beyond
     * {@code latestPlausibleYear} is rolled back a hundred years.</p>
     */
    private static LocalDate parseDate(String yymmdd, int latestPlausibleYear,
                                       List<String> warnings, String label) {
        if (!yymmdd.matches("\\d{6}")) {
            warnings.add("Could not read " + label + " from the machine-readable zone.");
            return null;
        }
        int year = 2000 + Integer.parseInt(yymmdd.substring(0, 2));
        if (year > latestPlausibleYear) {
            year -= 100;
        }
        try {
            return LocalDate.parse(String.format("%04d%s", year, yymmdd.substring(2)), YYMMDD);
        } catch (DateTimeParseException ex) {
            warnings.add("The " + label + " read from the machine-readable zone is not a real date.");
            return null;
        }
    }

    private static String trimFiller(String field) {
        return field.replace('<', ' ').trim().replaceAll("\\s+", " ");
    }

    private static String nonNull(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Machine-readable zone " + field + " is missing");
        }
        return value;
    }
}
