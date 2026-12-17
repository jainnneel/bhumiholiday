package com.test.coupen.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/**
 * Normalises a {@link FlipkartSearchResponse} into {@link Root1}.
 *
 * <p>The supplier already returns the legacy itinerary shape, so most of {@link Root} arrives
 * populated and correct. This class exists for the three places where its spelling differs from
 * what {@code FlightService} and the quote pages already consume, plus the null-safety the
 * downstream code does not perform for itself.</p>
 *
 * <h3>1. Sector keys</h3>
 * <pre>
 *   supplier : AMD_BOM_101020260600_AI-2918|BOM_DEL_101020261800_AI-2440
 *   emitted  : AI-2918-AMD-BOM-1791592200|AI-2440-BOM-DEL-1791637800
 * </pre>
 * Sector keys are passed through to the browser verbatim in {@code ResponseDto.sectorKeys}, and
 * {@code quote-modern.html} splits each segment on {@code "-"} expecting
 * {@code AIRLINE-FLIGHTNO-ORIGIN-DEST-EPOCH} to read the flight label and the real endpoints.
 * Emitting the supplier's own spelling would leave every card without a route. The same format
 * is what {@code FlightService.originFromSectorKey}/{@code destinationFromSectorKey} parse.
 * The stop count — {@code split("|").length - 1} — is unaffected either way.
 *
 * <h3>2. Arrival date</h3>
 * The supplier sends {@code firstDeparture.date} as {@code "10102026"} but
 * {@code lastArrival.date} as {@code "10/10/2026"}. {@code ResponseDto.toDate} is emitted raw,
 * and the quote page's {@code calcDuration} reads it positionally as {@code DDMMYYYY}, so the
 * arrival date is compacted to match.
 *
 * <h3>3. Passenger-type pricing</h3>
 * {@code pricingInfo} carries only the types actually searched — an infant-only search has
 * {@code INF} and {@code ADT} but no {@code CHD}. {@code FlightService} dereferences these
 * unconditionally, so a type that was searched but not quoted drops the itinerary (we cannot
 * price it), and a type that was not searched is filled with a zeroed stub (it is never read).
 */
@Component
public class FlipkartResponseAdapter {

    private static final Logger log = LoggerFactory.getLogger(FlipkartResponseAdapter.class);

    /** Departure stamp embedded in a supplier sector key: {@code 101020260600} = 10/10/2026 06:00. */
    private static final DateTimeFormatter SEGMENT_STAMP = DateTimeFormatter.ofPattern("ddMMyyyyHHmm");

    /** The supplier quotes domestic Indian schedules in local time, with no offset in the key. */
    private static final ZoneId SUPPLIER_ZONE = ZoneId.of("Asia/Kolkata");

    /** Length of the legacy compact date, {@code DDMMYYYY}. */
    private static final int COMPACT_DATE_LENGTH = 8;

    /**
     * Converts a supplier payload into the legacy model.
     *
     * <p>Passenger counts are needed to tell "this itinerary cannot price a passenger we were
     * asked about" (drop it) from "this type was not searched" (stub it). Itineraries that
     * cannot be represented faithfully are dropped rather than quoted with substituted values.</p>
     *
     * @return never null; {@code roots} is empty when the supplier returned nothing usable
     */
    public Root1 adapt(FlipkartSearchResponse response, int adults, int children, int infants) {
        Root1 root1 = new Root1();
        root1.roots = new ArrayList<>();

        if (response == null || response.cards == null) {
            return root1;
        }

        int dropped = 0;
        for (List<Root> card : response.cards) {
            if (card == null) continue;
            for (Root root : card) {
                if (root == null) continue;
                if (normalise(root, adults, children, infants)) {
                    root1.roots.add(root);
                } else {
                    dropped++;
                }
            }
        }

        if (dropped > 0) {
            // Not an error on its own, but a sudden rise means the supplier changed its payload.
            log.warn("Dropped {} of {} itineraries that could not be mapped for pax {}/{}/{}",
                    dropped, dropped + root1.roots.size(), adults, children, infants);
        }
        return root1;
    }

    /**
     * Rewrites one itinerary in place.
     *
     * @return true when the itinerary is complete enough to quote; false when it must be dropped
     */
    private boolean normalise(Root root, int adults, int children, int infants) {
        if (root.totalDurationInMinutes == null) return false;      // unboxed by FlightService
        if (!normaliseSectorKeys(root)) return false;
        if (!normaliseSchedule(root)) return false;
        if (!normalisePricing(root, adults, children, infants)) return false;

        if (root.airlineCodes == null) root.airlineCodes = new ArrayList<>();
        if (root.indicators == null) root.indicators = new Indicators();
        return true;
    }

    // ── Sector keys ───────────────────────────────────────────────────────────────────────

    private boolean normaliseSectorKeys(Root root) {
        if (root.sectorKeys == null || root.sectorKeys.isEmpty()) return false;

        ArrayList<String> rewritten = new ArrayList<>(root.sectorKeys.size());
        for (String sectorKey : root.sectorKeys) {
            if (sectorKey == null || sectorKey.isBlank()) return false;

            String[] segments = sectorKey.split("\\|");
            StringBuilder out = new StringBuilder(sectorKey.length());
            for (String segment : segments) {
                String legacy = toLegacySegment(segment);
                // A partly-rewritten key would put the wrong airports on the card and, via
                // originFromSectorKey, on the quote itself. Drop the itinerary instead.
                if (legacy == null) return false;
                if (out.length() > 0) out.append('|');
                out.append(legacy);
            }
            rewritten.add(out.toString());
        }
        root.sectorKeys = rewritten;
        return true;
    }

    /** {@code AMD_BOM_101020260600_AI-2918} → {@code AI-2918-AMD-BOM-1791592200}, or null. */
    private String toLegacySegment(String segment) {
        String[] parts = segment.split("_");
        if (parts.length != 4) return null;

        String origin = parts[0];
        String destination = parts[1];
        String stamp = parts[2];
        String flight = parts[3];

        int dash = flight.indexOf('-');
        if (dash <= 0 || dash == flight.length() - 1) return null;
        String airline = flight.substring(0, dash);
        String flightNumber = flight.substring(dash + 1);

        if (origin.isEmpty() || destination.isEmpty()) return null;

        long epochSeconds;
        try {
            epochSeconds = LocalDateTime.parse(stamp, SEGMENT_STAMP)
                    .atZone(SUPPLIER_ZONE)
                    .toEpochSecond();
        } catch (DateTimeParseException ex) {
            return null;
        }

        return airline + "-" + flightNumber + "-" + origin + "-" + destination + "-" + epochSeconds;
    }

    // ── Schedule ──────────────────────────────────────────────────────────────────────────

    private boolean normaliseSchedule(Root root) {
        if (root.firstDeparture == null || root.lastArrival == null) return false;
        if (root.firstDeparture.time == null || root.lastArrival.time == null) return false;

        String departureDate = compactDate(root.firstDeparture.date);
        String arrivalDate = compactDate(root.lastArrival.date);
        if (departureDate == null || arrivalDate == null) return false;

        root.firstDeparture.date = departureDate;
        root.lastArrival.date = arrivalDate;
        return true;
    }

    /**
     * Accepts {@code "10102026"} or {@code "10/10/2026"} and returns {@code "10102026"}.
     * Returns null for anything else: {@code toDate} feeds the browser's duration arithmetic
     * positionally, so a date in an unknown shape is worse than no itinerary.
     */
    private String compactDate(String date) {
        if (date == null) return null;
        String compact = date.replace("/", "");
        if (compact.length() != COMPACT_DATE_LENGTH) return null;
        for (int i = 0; i < COMPACT_DATE_LENGTH; i++) {
            if (!Character.isDigit(compact.charAt(i))) return null;
        }
        return compact;
    }

    // ── Pricing ───────────────────────────────────────────────────────────────────────────

    private boolean normalisePricing(Root root, int adults, int children, int infants) {
        if (root.priceBreakup == null || root.priceBreakup.fare == null) return false;

        Fare fare = root.priceBreakup.fare;
        if (fare.fk == null) return false;                      // booking key; no quote without it
        if (fare.pricingInfo == null) return false;

        PricingInfo pricingInfo = fare.pricingInfo;
        if (adults > 0 && pricingInfo.ADT == null) return false;
        if (children > 0 && pricingInfo.CHD == null) return false;
        if (infants > 0 && pricingInfo.INF == null) return false;

        // Types that were not searched are never read for a price, but FlightService and the
        // fare-breakup helper still dereference them; give them a zeroed stub, not a copy of
        // another passenger type, so a stray read cannot silently bill a wrong fare.
        if (pricingInfo.ADT == null) pricingInfo.ADT = zeroed();
        if (pricingInfo.CHD == null) pricingInfo.CHD = zeroed();
        if (pricingInfo.INF == null) pricingInfo.INF = zeroed();

        if (adults > 0 && pricingInfo.ADT.totalPrice == null) return false;
        if (children > 0 && pricingInfo.CHD.totalPrice == null) return false;
        if (infants > 0 && pricingInfo.INF.totalPrice == null) return false;

        if (pricingInfo.ADT.totalPrice == null) pricingInfo.ADT.totalPrice = 0;
        if (pricingInfo.CHD.totalPrice == null) pricingInfo.CHD.totalPrice = 0;
        if (pricingInfo.INF.totalPrice == null) pricingInfo.INF.totalPrice = 0;

        return true;
    }

    /** A priced-at-zero passenger type, for a type the search did not ask about. */
    private PessangerType zeroed() {
        PessangerType type = new PessangerType();
        type.totalPrice = 0;
        // baseFare stays null: "no base fare reported" is what suppresses the fare breakdown
        // downstream, and a zero here would be read as a real ₹0 base fare.
        return type;
    }
}
