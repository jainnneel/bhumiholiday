package com.test.coupen.service.passport;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Recovers the two TD3 machine-readable lines from raw OCR output.
 *
 * <p>OCR of the OCR-B font confuses a predictable set of glyph pairs — {@code O/0}, {@code I/1},
 * {@code S/5}, {@code B/8}. The MRZ layout is fixed by ICAO 9303, so every position is known in
 * advance to be numeric, alphabetic, or filler. That lets the confusions be resolved by position
 * rather than guessed at: a letter sitting in a date field can only ever have been a digit.</p>
 *
 * <p>Correction is applied <em>before</em> check-digit validation, so a corrected line still has
 * to satisfy the arithmetic to be accepted. The two stages are independent on purpose — this one
 * is allowed to be optimistic because {@link MrzParser} is not.</p>
 */
public final class MrzTextNormalizer {

    /** TD3 (passport) format: two lines of exactly 44 characters. */
    public static final int TD3_LINE_LENGTH = 44;

    /** Tolerance when picking candidate lines out of OCR output before padding to 44. */
    private static final int MAX_CANDIDATE_LENGTH = 48;
    private static final int MIN_LINE_TWO_LENGTH = 40;
    private static final int MIN_LINE_ONE_LENGTH = 10;

    /**
     * The fixed TD3 layout of line two, as far as the expiry check digit.
     *
     * <p>Document number, its check digit, the issuing nationality, date of birth and its check
     * digit, sex, then date of expiry and its check digit — positions 0 to 27. The remainder is
     * the optional personal number, which varies by state and is deliberately not constrained.</p>
     */
    private static final Pattern LINE_TWO_LAYOUT = Pattern.compile(
            "^[A-Z0-9<]{9}[0-9][A-Z<]{3}[0-9]{6}[0-9][MFX<][0-9]{6}[0-9]");

    /**
     * How many consecutive text lines may be joined to rebuild one machine-readable line.
     *
     * <p>Recognition does not reliably return the zone as two lines. A gap in the print, or a
     * fold in the page, splits one 44-character line into several — so candidates are assembled
     * from short runs of adjacent lines rather than read off one at a time.</p>
     */
    private static final int MAX_FRAGMENTS = 3;

    /**
     * Length of a trailing run of one repeated letter that is taken to be misrecognised filler.
     *
     * <p>No surname or given name ends in five of the same letter, so above this length the run
     * can only be the chevron padding at the end of line one.</p>
     */
    private static final int MISREAD_FILLER_RUN = 5;

    /** Glyphs the OCR-B chevron is most often confused with. */
    private static final String CHEVRON_LOOKALIKES = "KLCIT";

    /** Line one is fixed-width up to here: document code, then the issuing state. */
    private static final int NAME_FIELD_START = 5;

    /** How far into line one the issuing state is looked for when checking alignment. */
    private static final int ISSUING_STATE_SEARCH_LIMIT = 8;

    /**
     * Whether a stripped line could be the second machine-readable line.
     *
     * <p>Tested against the fixed TD3 layout rather than by counting digits. Density alone is far
     * too weak a signal on a passport: the printed page carries a file number, a PIN code and two
     * more dates, and adjacent lines of that join into something with plenty of digits in it.
     * Matching the layout — nine characters of document number, then a check digit, then a
     * three-letter state, then six digits of date — costs nothing extra and cannot be satisfied
     * by an address.</p>
     *
     * <p>It also settles alignment. A fragment of line two has the right characters in the wrong
     * columns, so it fails the pattern and cannot be mistaken for the whole line — which matters,
     * because accepting one would shift every field past the break while still reading as a
     * well-formed passport.</p>
     *
     * <p>The candidate is OCR-corrected before matching, so a nationality recognised as
     * {@code 1ND} is judged on its repaired form, exactly as the parser will see it.</p>
     */
    public static boolean isPlausibleLineTwo(String strippedLine) {
        if (strippedLine == null
                || strippedLine.length() < MIN_LINE_TWO_LENGTH
                || strippedLine.length() > MAX_CANDIDATE_LENGTH) {
            return false;
        }
        return LINE_TWO_LAYOUT.matcher(correctLineTwo(strippedLine)).find();
    }

    /**
     * Whether a stripped line could be the first machine-readable line.
     *
     * <p>Deliberately far more permissive than its counterpart. Line one ends in a long run of
     * filler that recognition frequently drops or renders as letters, so it routinely arrives
     * short — but it carries no check digits and nothing after it depends on its length, so a
     * truncated line one costs at most a truncated name. Rejecting it would instead cost the
     * whole scan, including the line two that read perfectly.</p>
     */
    public static boolean isPlausibleLineOne(String strippedLine) {
        if (strippedLine == null
                || strippedLine.length() < MIN_LINE_ONE_LENGTH
                || strippedLine.length() > MAX_CANDIDATE_LENGTH) {
            return false;
        }
        // The document code and issuing state are the one part of line one that is reliably
        // legible, and they are enough to tell it apart from a stray line of printed text.
        return strippedLine.charAt(0) == 'P' || strippedLine.indexOf('<') >= 0;
    }

    private static final Map<Character, Character> TO_DIGIT = Map.of(
            'O', '0', 'D', '0', 'Q', '0',
            'I', '1', 'L', '1',
            'Z', '2',
            'S', '5',
            'B', '8',
            'G', '6',
            'T', '7');

    private static final Map<Character, Character> TO_LETTER = Map.of(
            '0', 'O',
            '1', 'I',
            '2', 'Z',
            '5', 'S',
            '8', 'B',
            '6', 'G',
            '7', 'T');

    private MrzTextNormalizer() {
    }

    /**
     * Scans raw OCR text for the MRZ block.
     *
     * <p>Scanning runs bottom-up because the MRZ is the last thing on the page, and the first
     * adjacent pair of plausible lines wins. Returns empty when no pair is found — the caller
     * reports that as a failed read rather than parsing whatever was closest.</p>
     */
    public static Optional<String[]> locate(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return Optional.empty();
        }

        List<String> lines = new ArrayList<>();
        for (String line : rawText.split("\\R")) {
            String stripped = stripToMrzAlphabet(line);
            if (!stripped.isEmpty()) {
                lines.add(stripped);
            }
        }

        // Anchored on line two, which is the reliable one. Searching for a matching pair instead
        // would throw away a perfectly good line two whenever line one came back mangled — and
        // line one, being mostly filler, is the line that comes back mangled.
        for (int end = lines.size() - 1; end >= 1; end--) {
            String lineTwo = null;
            int startsAt = end;

            String assembled = "";
            for (int start = end; start > Math.max(-1, end - MAX_FRAGMENTS); start--) {
                assembled = lines.get(start) + assembled;
                if (assembled.length() > MAX_CANDIDATE_LENGTH) {
                    break; // Joining more fragments can only make it longer.
                }
                if (!isPlausibleLineTwo(assembled)) {
                    continue;
                }
                lineTwo = assembled;
                startsAt = start;
                if (assembled.length() == TD3_LINE_LENGTH) {
                    // A shorter assembly is a fragment of this one, and taking it would shift
                    // every field past the break. An exact-length match ends the search.
                    break;
                }
            }

            if (lineTwo != null) {
                Optional<String> lineOne = findLineOneAbove(lines, startsAt);
                if (lineOne.isPresent()) {
                    return Optional.of(new String[]{padOrTrim(lineOne.get()), padOrTrim(lineTwo)});
                }
            }
        }
        return Optional.empty();
    }

    /**
     * Rebuilds line one from the text lines immediately above line two.
     *
     * <p>An assembly beginning with the document code is taken as conclusive. Without that
     * anchor, joining upwards would keep absorbing whatever printed text sits above the zone —
     * each longer assembly still containing a chevron, and so still looking plausible.</p>
     */
    private static Optional<String> findLineOneAbove(List<String> lines, int below) {
        String assembled = "";
        String fallback = null;

        for (int i = below - 1; i > Math.max(-1, below - 1 - MAX_FRAGMENTS); i--) {
            assembled = lines.get(i) + assembled;
            if (assembled.length() > MAX_CANDIDATE_LENGTH) {
                break;
            }
            if (!isPlausibleLineOne(assembled)) {
                continue;
            }
            if (assembled.charAt(0) == 'P') {
                return Optional.of(assembled);
            }
            if (fallback == null) {
                fallback = assembled;
            }
        }
        return Optional.ofNullable(fallback);
    }

    /**
     * Removes everything OCR may have added around the MRZ alphabet.
     *
     * <p>Chevrons are routinely mis-read as guillemets or similar angular glyphs, and spacing
     * inside the MRZ is meaningless, so both are folded back to filler before anything else.</p>
     */
    public static String stripToMrzAlphabet(String line) {
        String upper = line.toUpperCase()
                .replace('«', '<')
                .replace('»', '<')
                .replace('‹', '<')
                .replace('›', '<')
                .replace('≤', '<')
                .replace('^', '<');

        StringBuilder out = new StringBuilder(upper.length());
        for (char c : upper.toCharArray()) {
            if ((c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '<') {
                out.append(c);
            }
        }
        return out.toString();
    }

    private static String padOrTrim(String line) {
        if (line.length() >= TD3_LINE_LENGTH) {
            return line.substring(0, TD3_LINE_LENGTH);
        }
        return line + "<".repeat(TD3_LINE_LENGTH - line.length());
    }

    /**
     * Shifts line one back into its columns when recognition dropped or added leading
     * characters.
     *
     * <p>Line one is fixed-width: document code, then the issuing state at positions 2 to 4,
     * then the name. Losing the leading {@code P} — which happens, the glyph sits alone at the
     * margin — slides every later field one column left, and the surname comes back missing its
     * first letter. Nothing within line one reveals this, since it carries no check digit.</p>
     *
     * <p>Line two does reveal it. Its nationality code is the same three letters as the issuing
     * state in all but a handful of cases, and line two is check-digit verified, so finding
     * those letters in line one says exactly where the columns really begin. The search is
     * confined to the first few characters so a name containing the code cannot be mistaken for
     * it, and a line that is already aligned is returned untouched.</p>
     */
    public static String alignLineOne(String strippedLine1, String nationalityCode) {
        if (strippedLine1 == null || nationalityCode == null || nationalityCode.length() != 3) {
            return strippedLine1;
        }

        int searchLimit = Math.min(strippedLine1.length(), ISSUING_STATE_SEARCH_LIMIT);
        int at = strippedLine1.substring(0, searchLimit).indexOf(nationalityCode);
        if (at < 0 || at == NAME_FIELD_START - 3) {
            return strippedLine1; // Not found, or already in its proper columns.
        }

        if (at > NAME_FIELD_START - 3) {
            return strippedLine1.substring(at - (NAME_FIELD_START - 3));
        }
        // Characters were lost ahead of the state code. TD3 is a passport format and line two
        // has already verified as one, so the document code is restored rather than padded
        // with filler — which would otherwise read back as "this may not be a passport".
        return "P<".substring(0, (NAME_FIELD_START - 3) - at) + strippedLine1;
    }

    /**
     * Applies positional OCR correction to line one.
     *
     * <p>Position 0 is the document code, 2-4 the issuing state, and 5 onward the name field —
     * all alphabetic or filler, so stray digits there are mis-read letters.</p>
     */
    public static String correctLineOne(String line) {
        char[] chars = padOrTrim(line).toCharArray();
        chars[0] = toLetter(chars[0]);
        for (int i = 2; i < TD3_LINE_LENGTH; i++) {
            if (chars[i] != '<') {
                chars[i] = toLetter(chars[i]);
            }
        }
        return repairNameFieldFiller(new String(chars));
    }

    /**
     * Restores chevrons in the name field that were recognised as letters.
     *
     * <p>The chevron is the least legible glyph in OCR-B and comes back as {@code L} or {@code K}
     * often enough that the padding at the end of line one arrives as a long run of letters
     * instead. Left alone, that run is read as part of the given names.</p>
     *
     * <p>The repair is anchored on a run of at least {@value #MISREAD_FILLER_RUN} identical
     * letters, which no real name ends in. Finding one also establishes that the chevron is being
     * misrecognised on this line, which licenses the second repair: the surname separator is the
     * only other place a chevron carries meaning, and the same confusion will have reached it.
     * Without that second step the surname and given names are run together.</p>
     *
     * <p>Nothing else is corrected. A single trailing {@code K} or {@code L} is left exactly as
     * read — it is as likely to be the last letter of DEEPAK or ANIL as a stray chevron, and
     * quietly truncating somebody's name is worse than showing it for confirmation.</p>
     */
    private static String repairNameFieldFiller(String line) {
        String prefix = line.substring(0, NAME_FIELD_START);
        char[] name = line.substring(NAME_FIELD_START).toCharArray();

        // The line must end in a letter. Padding occupies the last column of a passport's name
        // field, so a letter sitting there was a chevron; a letter with clean padding after it
        // is the last letter of a name. That distinction is the whole safeguard here — it is
        // what separates misrecognised filler from the K in DEEPAK or the L in ANIL.
        char glyph = name[name.length - 1];
        if (!Character.isLetter(glyph)) {
            return line;
        }

        // Walk back over the tail, which may interleave real chevrons with misrecognised ones —
        // a page is not misread uniformly, so the padding often comes back part '<' and part
        // letter. A second distinct letter ends the tail: that is name, not filler.
        int letters = 0;
        int chevrons = 0;
        int start = name.length;

        while (start > 0) {
            char c = name[start - 1];
            if (c == '<') {
                chevrons++;
            } else if (c == glyph) {
                letters++;
            } else {
                break;
            }
            start--;
        }

        // A long run of one letter is filler whatever the letter, since no name ends that way.
        // A shorter run needs corroboration: chevrons beside it, and a letter the chevron is
        // actually mistaken for.
        boolean misread = letters >= MISREAD_FILLER_RUN
                || (chevrons > 0 && CHEVRON_LOOKALIKES.indexOf(glyph) >= 0);
        if (!misread) {
            return line;
        }

        for (int i = start; i < name.length; i++) {
            name[i] = '<';
        }

        int separator = new String(name).indexOf('<');
        if (separator >= 0 && separator + 1 < name.length
                && CHEVRON_LOOKALIKES.indexOf(name[separator + 1]) >= 0) {
            name[separator + 1] = '<';
        }
        return prefix + new String(name);
    }

    /**
     * Applies positional OCR correction to line two.
     *
     * <p>Only the unambiguously-typed positions are touched. The document number (0-8) and the
     * personal-number field (28-41) are alphanumeric in the spec, so nothing can be inferred
     * about them from position alone and they are left exactly as read.</p>
     */
    public static String correctLineTwo(String line) {
        char[] chars = padOrTrim(line).toCharArray();

        chars[9] = toDigit(chars[9]);                      // document number check digit
        for (int i = 10; i <= 12; i++) {                   // nationality
            if (chars[i] != '<') {
                chars[i] = toLetter(chars[i]);
            }
        }
        for (int i = 13; i <= 19; i++) {                   // date of birth + check digit
            chars[i] = toDigit(chars[i]);
        }
        for (int i = 21; i <= 27; i++) {                   // date of expiry + check digit
            chars[i] = toDigit(chars[i]);
        }
        chars[42] = toDigit(chars[42]);                    // personal number check digit
        chars[43] = toDigit(chars[43]);                    // composite check digit

        return new String(chars);
    }

    private static char toDigit(char c) {
        if (c == '<') {
            return c;
        }
        return TO_DIGIT.getOrDefault(c, c);
    }

    private static char toLetter(char c) {
        return TO_LETTER.getOrDefault(c, c);
    }
}
