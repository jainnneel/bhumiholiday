package com.test.coupen.service.passport;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Best-effort extraction of the printed fields that the machine-readable zone does not carry.
 *
 * <p>Place of birth, place of issue and date of issue exist only in the visual zone, so unlike
 * {@link MrzParser} there are no check digits to fall back on and nothing here can be proven
 * correct. Results are therefore reported separately and marked low confidence — they are
 * suitable for pre-filling a form the traveller then confirms, and not for anything that must be
 * right without a human looking at it.</p>
 *
 * <p>Matching is anchored on field labels rather than absolute position, because scan crop and
 * skew move the text around while the labels stay adjacent to their values.</p>
 */
@Component
public class VisualZoneParser {

    private static final Pattern PLACE_OF_BIRTH = labelPattern("PLACE\\s*OF\\s*BIRTH");
    private static final Pattern PLACE_OF_ISSUE = labelPattern("PLACE\\s*OF\\s*ISSUE");
    private static final Pattern DATE_OF_ISSUE = labelPattern("DATE\\s*OF\\s*ISSUE");
    /** "Passport No." — the O is routinely recognised as a zero. */
    private static final Pattern PASSPORT_NUMBER = labelPattern("PASSPORT\\s*N[O0]");

    /**
     * A printed document number: six to twelve characters with at least two digits in them.
     * Loose on purpose, since the format differs by issuing state — this value is only ever
     * compared against the machine-readable zone, never used in its place.
     */
    private static final Pattern DOCUMENT_NUMBER_VALUE =
            Pattern.compile("\\b(?=[A-Z0-9]*[0-9][A-Z0-9]*[0-9])[A-Z0-9]{6,12}\\b");

    private static final Pattern DATE_VALUE =
            Pattern.compile("(\\d{2})\\s*[/\\-. ]\\s*(\\d{2})\\s*[/\\-. ]\\s*(\\d{4})");

    /** Guards against a label's value being swallowed by the next field's label. */
    private static final Pattern ANY_LABEL = Pattern.compile(
            "\\b(PLACE|DATE|NAME|SURNAME|GIVEN|NATIONALITY|SEX|TYPE|COUNTRY|PASSPORT|"
                    + "HOLDER|SIGNATURE|FILE|OLD|OBSERVATION)\\b", Pattern.CASE_INSENSITIVE);

    /** How far past a label to keep looking before giving up on its value. */
    private static final int MAX_LOOKAHEAD_LINES = 2;

    /** Characters inspected before a label, to see what qualifies it. */
    private static final int PRECEDING_WORD_WINDOW = 6;

    private static final int MIN_VALUE_LENGTH = 2;
    private static final int MAX_VALUE_LENGTH = 45;

    public VisualZoneData parse(String rawText) {
        List<String> lines = readableLines(rawText);
        List<String> warnings = new ArrayList<>();

        String placeOfBirth = findTextValue(lines, PLACE_OF_BIRTH).orElse(null);
        String placeOfIssue = findTextValue(lines, PLACE_OF_ISSUE).orElse(null);
        LocalDate dateOfIssue = findDateValue(lines, DATE_OF_ISSUE).orElse(null);
        String documentNumber = findDocumentNumber(lines).orElse(null);

        if (placeOfBirth == null) {
            warnings.add("Place of birth could not be read from the printed page.");
        }
        if (placeOfIssue == null) {
            warnings.add("Place of issue could not be read from the printed page.");
        }
        if (dateOfIssue == null) {
            warnings.add("Date of issue could not be read from the printed page.");
        }

        return new VisualZoneData(placeOfBirth, placeOfIssue, dateOfIssue, documentNumber,
                List.copyOf(warnings));
    }

    /**
     * Reads the passport number printed above the photograph.
     *
     * <p>Not used as a value — the machine-readable zone supplies that. It exists to be
     * compared against the zone, because the ICAO check digit cannot detect every misread. A
     * character and the digit ten below it (A and 0, B and 1, and so on up to J and 9) differ
     * by exactly ten, and ten times any of the weights 7, 3 and 1 is zero modulo ten — so a
     * {@code B} recognised as a {@code 1} leaves the check digit unchanged and the number
     * verifies while being wrong. The printed number is read by different means from a
     * different part of the page, so it fails independently.</p>
     */
    private Optional<String> findDocumentNumber(List<String> lines) {
        for (int i = 0; i < lines.size(); i++) {
            Matcher matcher = PASSPORT_NUMBER.matcher(lines.get(i));
            while (matcher.find()) {
                // Indian passports print "Old Passport No. with Date and Place of Issue" on the
                // back page. Matching that compares the zone against a superseded number and
                // reports a mismatch on a perfectly good passport.
                if (isSupersededLabel(lines.get(i), matcher.start())) {
                    continue;
                }
                Optional<String> sameLine =
                        firstDocumentNumber(lines.get(i).substring(matcher.end()));
                if (sameLine.isPresent()) {
                    return sameLine;
                }
                for (int j = i + 1; j <= Math.min(i + MAX_LOOKAHEAD_LINES, lines.size() - 1); j++) {
                    Optional<String> below = firstDocumentNumber(lines.get(j));
                    if (below.isPresent()) {
                        return below;
                    }
                }
            }
        }
        return Optional.empty();
    }

    private static boolean isSupersededLabel(String line, int labelStart) {
        String preceding = line.substring(Math.max(0, labelStart - PRECEDING_WORD_WINDOW),
                labelStart);
        return preceding.toUpperCase().contains("OLD");
    }

    private static Optional<String> firstDocumentNumber(String text) {
        // Dates are removed first: an eight-digit date otherwise reads as a document number.
        String candidate = DATE_VALUE.matcher(text.toUpperCase()).replaceAll(" ");
        Matcher matcher = DOCUMENT_NUMBER_VALUE.matcher(candidate);
        return matcher.find() ? Optional.of(matcher.group()) : Optional.empty();
    }

    /**
     * Finds a label, then takes its value from the remainder of the same line or the lines just
     * below — the two layouts used when a field sits beside or beneath its caption.
     */
    private Optional<String> findTextValue(List<String> lines, Pattern label) {
        for (int i = 0; i < lines.size(); i++) {
            Matcher matcher = label.matcher(lines.get(i));
            if (!matcher.find()) {
                continue;
            }
            String sameLine = cleanValue(lines.get(i).substring(matcher.end()));
            if (isPlausibleValue(sameLine)) {
                return Optional.of(sameLine);
            }
            for (int j = i + 1; j <= Math.min(i + MAX_LOOKAHEAD_LINES, lines.size() - 1); j++) {
                String candidate = cleanValue(lines.get(j));
                if (isPlausibleValue(candidate)) {
                    return Optional.of(candidate);
                }
            }
        }
        return Optional.empty();
    }

    private Optional<LocalDate> findDateValue(List<String> lines, Pattern label) {
        for (int i = 0; i < lines.size(); i++) {
            Matcher matcher = label.matcher(lines.get(i));
            if (!matcher.find()) {
                continue;
            }
            Optional<LocalDate> sameLine = firstDate(lines.get(i).substring(matcher.end()));
            if (sameLine.isPresent()) {
                return sameLine;
            }
            for (int j = i + 1; j <= Math.min(i + MAX_LOOKAHEAD_LINES, lines.size() - 1); j++) {
                Optional<LocalDate> below = firstDate(lines.get(j));
                if (below.isPresent()) {
                    return below;
                }
            }
        }
        return Optional.empty();
    }

    private static Optional<LocalDate> firstDate(String text) {
        Matcher matcher = DATE_VALUE.matcher(text);
        while (matcher.find()) {
            try {
                return Optional.of(LocalDate.of(
                        Integer.parseInt(matcher.group(3)),
                        Integer.parseInt(matcher.group(2)),
                        Integer.parseInt(matcher.group(1))));
            } catch (RuntimeException ex) {
                // Not a real date — most likely OCR noise shaped like one. Keep scanning.
            }
        }
        return Optional.empty();
    }

    /**
     * Strips the decoration that surrounds a printed value.
     *
     * <p>Indian passports label each field bilingually and print place and date side by side, so
     * a captured value routinely trails a date or separator that belongs to the neighbouring
     * column.</p>
     */
    private static String cleanValue(String raw) {
        String value = DATE_VALUE.matcher(raw).replaceAll(" ");
        // Latin only. The English visual zone of an ICAO passport is Latin script, so anything
        // else is the native-script half of a bilingual caption rather than a value.
        value = value.replaceAll("[^A-Za-z0-9 .,'()\\-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        // Leading separator left behind by a "Label / <native script>" caption.
        value = value.replaceAll("^[/:,.\\-\\s]+", "").trim();
        return value;
    }

    /**
     * Decides whether a captured string is a real printed value.
     *
     * <p>Passports print their values in capitals, whereas OCR run over a native-script caption
     * tends to come back as mixed-case Latin noise. Requiring upper-case dominance discards that
     * noise. It can also discard a genuine value on a poor scan — which is the right way round
     * for this endpoint: a missing place of birth is typed in by the traveller, while a wrong one
     * looks plausible enough to be confirmed without anyone noticing.</p>
     */
    private static boolean isPlausibleValue(String value) {
        if (value.length() < MIN_VALUE_LENGTH || value.length() > MAX_VALUE_LENGTH) {
            return false;
        }
        if (ANY_LABEL.matcher(value).find()) {
            return false;
        }
        long letters = value.chars().filter(Character::isLetter).count();
        if (letters < 2 || letters * 2 < value.length()) {
            return false;
        }
        long upper = value.chars().filter(Character::isUpperCase).count();
        return upper * 5 >= letters * 3;
    }

    private static List<String> readableLines(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return List.of();
        }
        return rawText.lines()
                .map(String::trim)
                .filter(line -> !line.isEmpty())
                .toList();
    }

    private static Pattern labelPattern(String label) {
        return Pattern.compile(label, Pattern.CASE_INSENSITIVE);
    }

    /**
     * Printed fields absent from the machine-readable zone, with the reasons any are missing.
     *
     * <p>{@code documentNumber} is the exception: it duplicates the zone rather than adding to
     * it, and exists only to be checked against it.</p>
     */
    public record VisualZoneData(String placeOfBirth,
                                 String placeOfIssue,
                                 LocalDate dateOfIssue,
                                 String documentNumber,
                                 List<String> warnings) {
    }
}
