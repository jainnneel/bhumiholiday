package com.test.coupen.service.passport;

import com.test.coupen.dto.PassportDetails;
import com.test.coupen.dto.PassportParseRequest;
import com.test.coupen.dto.PassportParseResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Turns browser OCR output into verified passport fields.
 *
 * <p>Stateless by design: nothing is persisted and nothing is cached. A passport is the most
 * sensitive document a traveller hands over, and the cheapest way to keep it safe is not to hold
 * it. Callers that need to retain the result do so under their own retention policy.</p>
 *
 * <p>The same rule governs the logs — status, counts and which checks failed are recorded, but
 * no name, number or date ever is. A support engineer can tell that a scan failed and why,
 * without the log becoming a store of passport data.</p>
 */
@Service
public class PassportExtractionService {

    private static final Logger log = LoggerFactory.getLogger(PassportExtractionService.class);

    /** Indian passports are issued for ten years, or five for holders under eighteen. */
    private static final int ADULT_VALIDITY_YEARS = 10;
    private static final int MINOR_VALIDITY_YEARS = 5;
    private static final String INDIA = "IND";

    private final MrzParser mrzParser;
    private final VisualZoneParser visualZoneParser;

    public PassportExtractionService(MrzParser mrzParser, VisualZoneParser visualZoneParser) {
        this.mrzParser = mrzParser;
        this.visualZoneParser = visualZoneParser;
    }

    /**
     * Parses a submitted scan.
     *
     * @throws IllegalArgumentException when the request carries neither raw text nor an explicit
     *                                  machine-readable zone
     */
    public PassportParseResponse extract(PassportParseRequest request) {
        if (!request.hasExplicitMrz() && !request.hasRawText()) {
            throw new IllegalArgumentException(
                    "Provide either rawText, or both mrzLine1 and mrzLine2");
        }

        Optional<MrzData> parsed = readMrz(request);
        if (parsed.isEmpty()) {
            log.info("Passport parse failed | reason=mrz-not-found rawTextChars={}",
                    request.hasRawText() ? request.rawText().length() : 0);
            return PassportParseResponse.failed(List.of(
                    "No machine-readable zone was found. Photograph the page so that the two "
                            + "lines of characters at the bottom are fully visible and in focus."));
        }

        MrzData mrz = parsed.get();
        VisualZoneParser.VisualZoneData visual = request.hasRawText()
                ? visualZoneParser.parse(request.rawText())
                : new VisualZoneParser.VisualZoneData(null, null, null, null,
                        List.of("Printed fields were not read because no page text was supplied."));

        List<String> warnings = new ArrayList<>(mrz.warnings());
        warnings.addAll(visual.warnings());
        warnings.addAll(crossValidate(mrz, visual.dateOfIssue()));

        // A contradiction between the two zones outranks the check digits. They can agree on a
        // value the printed page disagrees with, so passing them is not on its own enough to
        // report the read as verified.
        boolean contradicted = documentNumbersDisagree(mrz, visual);
        if (contradicted) {
            warnings.add("The passport number in the machine-readable zone ("
                    + mrz.documentNumber() + ") does not match the one printed on the page ("
                    + visual.documentNumber() + "). Check which is correct before booking — a "
                    + "check digit cannot tell a letter from the digit ten below it, so a "
                    + "misread here can still reconcile.");
        }

        PassportDetails details = toDetails(mrz, visual);
        PassportParseResponse.Status status = mrz.fullyVerified() && !contradicted
                ? PassportParseResponse.Status.VERIFIED
                : PassportParseResponse.Status.PARTIAL;

        log.info("Passport parse complete | status={} issuingState={} failedChecks={} warnings={}",
                status, mrz.issuingState(), failedChecks(mrz), warnings.size());

        return new PassportParseResponse(
                status,
                details,
                mrz.checks(),
                List.copyOf(warnings),
                new PassportParseResponse.Mrz(mrz.line1(), mrz.line2()));
    }

    /**
     * Prefers the zone the client isolated, since a targeted crop is read far more accurately
     * than the same lines buried in a full-page pass. Falls back to locating it in the page text
     * — and also falls back when the explicit lines turn out not to be TD3 at all.
     */
    private Optional<MrzData> readMrz(PassportParseRequest request) {
        if (request.hasExplicitMrz()) {
            try {
                return Optional.of(mrzParser.parse(request.mrzLine1(), request.mrzLine2()));
            } catch (IllegalArgumentException ex) {
                log.debug("Supplied MRZ lines were not TD3; falling back to full-text scan", ex);
            }
        }
        return request.hasRawText()
                ? mrzParser.parseFromRawText(request.rawText())
                : Optional.empty();
    }

    /**
     * Sanity checks that span the two zones.
     *
     * <p>These compare independently-read values, so a disagreement means one of the reads is
     * wrong even when both passed their own validation. They warn rather than reject — a genuine
     * document with an unusual validity period is possible, and refusing it outright would be
     * worse than flagging it.</p>
     */
    private List<String> crossValidate(MrzData mrz, LocalDate dateOfIssue) {
        List<String> warnings = new ArrayList<>();
        LocalDate expiry = mrz.dateOfExpiry();
        LocalDate birth = mrz.dateOfBirth();

        if (birth != null && birth.isAfter(LocalDate.now())) {
            warnings.add("The date of birth reads as a future date — the scan was misread.");
        }
        if (birth != null && expiry != null && expiry.isBefore(birth)) {
            warnings.add("The expiry date precedes the date of birth — the scan was misread.");
        }
        if (dateOfIssue != null && expiry != null) {
            if (!dateOfIssue.isBefore(expiry)) {
                warnings.add("The issue date is not before the expiry date — one of them "
                        + "was misread.");
            } else if (INDIA.equals(mrz.issuingState())
                    && !isStandardValidity(dateOfIssue, expiry)) {
                warnings.add("Validity is roughly "
                        + ChronoUnit.YEARS.between(dateOfIssue, expiry)
                        + " years, which is neither the " + MINOR_VALIDITY_YEARS + " nor "
                        + ADULT_VALIDITY_YEARS
                        + " years an Indian passport is issued for — confirm the issue date.");
            }
        }
        return warnings;
    }

    /**
     * Whether the two zones report different passport numbers.
     *
     * <p>Compared on letters and digits alone. The printed number is read from noisy page text
     * and routinely arrives with a stray space or punctuation mark, and warning about that
     * would train whoever reads these to ignore the warning.</p>
     */
    private static boolean documentNumbersDisagree(MrzData mrz,
                                                   VisualZoneParser.VisualZoneData visual) {
        String fromZone = normalise(mrz.documentNumber());
        String fromPage = normalise(visual.documentNumber());
        return fromZone != null && fromPage != null && !fromZone.equals(fromPage);
    }

    private static String normalise(String documentNumber) {
        if (documentNumber == null) {
            return null;
        }
        String cleaned = documentNumber.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        return cleaned.isEmpty() ? null : cleaned;
    }

    /**
     * Whether the gap between issue and expiry matches a standard term.
     *
     * <p>A passport expires on the day <em>before</em> the anniversary of its issue, so the
     * elapsed whole years are one short of the term — a five-year document measures as four.
     * Comparing against the anniversary itself, with a couple of days of slack for the
     * convention, avoids warning about every correctly-read passport.</p>
     */
    private static boolean isStandardValidity(LocalDate issue, LocalDate expiry) {
        return matchesTerm(issue, expiry, MINOR_VALIDITY_YEARS)
                || matchesTerm(issue, expiry, ADULT_VALIDITY_YEARS);
    }

    private static boolean matchesTerm(LocalDate issue, LocalDate expiry, int years) {
        LocalDate anniversary = issue.plusYears(years);
        return Math.abs(ChronoUnit.DAYS.between(anniversary, expiry)) <= 2;
    }

    private PassportDetails toDetails(MrzData mrz, VisualZoneParser.VisualZoneData visual) {
        LocalDate expiry = mrz.dateOfExpiry();
        return new PassportDetails(
                mrz.documentNumber(),
                mrz.documentCode(),
                mrz.issuingState(),
                mrz.nationalityCode(),
                NationalityResolver.resolve(mrz.nationalityCode()),
                mrz.surname(),
                mrz.givenNames(),
                mrz.sex(),
                mrz.dateOfBirth(),
                expiry,
                emptyToNull(mrz.personalNumber()),
                visual.placeOfBirth(),
                visual.placeOfIssue(),
                visual.dateOfIssue(),
                expiry == null ? null : expiry.isBefore(LocalDate.now()));
    }

    /** Field names only — the values behind a failed check are still passport data. */
    private static String failedChecks(MrzData mrz) {
        return mrz.checks().entrySet().stream()
                .filter(entry -> !entry.getValue())
                .map(java.util.Map.Entry::getKey)
                .reduce((a, b) -> a + "," + b)
                .orElse("none");
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
