package com.test.coupen.service;

import org.junit.jupiter.api.Test;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Regression cover for the connecting-itinerary mapping.
 *
 * <p>Fixture is the real AMD→BOM→GOX card returned by the supplier for 06/09/2026:
 * QP-1194 departs AMD 04:50 and lands BOM 06:15; QP-1105 departs BOM 13:05 and lands
 * GOX 14:30. Gate-to-gate is therefore 9h 40m, not the 1h 25m of the first leg.</p>
 */
class FlightResponseAdapterTest {

    private static final String LEG1 = "QP-1194-AMD-BOM-1788650400";
    private static final String LEG2 = "QP-1105-BOM-GOX-1788680100";

    private final FlightResponseAdapter adapter = new FlightResponseAdapter();

    @Test
    void connectingItineraryReportsFinalArrivalNotTheLayover() {
        Root root = adaptSingleRoot(twoLegResponse());

        assertEquals("04:50", root.firstDeparture.time, "departure is the first leg");
        assertEquals("14:30", root.lastArrival.time, "arrival must be GOX, not BOM 06:15");
        assertEquals("06092026", root.lastArrival.date);
        assertEquals(580, root.totalDurationInMinutes, "9h40m gate-to-gate, not 85m");
        assertEquals(1, root.sectorKeys.size());
        assertEquals(LEG1 + "|" + LEG2, root.sectorKeys.get(0));
    }

    @Test
    void overnightArrivalRollsOntoTheNextDay() {
        NewCleartripResponse r = twoLegResponse();
        r.flights.get(LEG2).arrival.airport.time = "2026-09-07T06:05:00.000+05:30";

        Root root = adaptSingleRoot(r);

        assertEquals("07092026", root.lastArrival.date, "arrival date must roll over");
        assertEquals("06:05", root.lastArrival.time);
    }

    @Test
    void baseFareIsCarriedThroughForTheFareBreakdown() {
        Root root = adaptSingleRoot(twoLegResponse());

        assertEquals(8242, root.priceBreakup.fare.pricingInfo.ADT.totalPrice);
        assertEquals(6339, root.priceBreakup.fare.pricingInfo.ADT.baseFare,
                "base fare comes from the supplier's BF component");
    }

    @Test
    void fareIsDroppedWhenASegmentCannotBeResolved() {
        NewCleartripResponse r = twoLegResponse();
        r.flights.remove(LEG2);                       // connecting leg missing

        Root1 adapted = adapter.adapt(r);

        assertTrue(adapted.roots.isEmpty(),
                "a half-resolved itinerary has an unknown arrival and must not be quoted");
    }

    @Test
    void directFlightStillMapsCorrectly() {
        NewCleartripResponse r = new NewCleartripResponse();
        r.flights = new HashMap<>();
        r.flights.put("6E-6345-AMD-GOI-1788691500",
                flight("6E", "AMD", "2026-09-06T16:15:00.000+05:30",
                        "GOI", "2026-09-06T17:55:00.000+05:30", 1, 40));
        r.fares = new LinkedHashMap<>();
        r.fares.put("F", fare(List.of("6E-6345-AMD-GOI-1788691500"), 9134.0, 7300.0));

        Root root = adaptSingleRoot(r);

        assertEquals("16:15", root.firstDeparture.time);
        assertEquals("17:55", root.lastArrival.time);
        assertEquals(100, root.totalDurationInMinutes);
        assertFalse(root.sectorKeys.get(0).contains("|"), "non-stop has a single segment");
    }

    // ── fixture builders ──────────────────────────────────────────────────────────

    private Root adaptSingleRoot(NewCleartripResponse response) {
        Root1 adapted = adapter.adapt(response);
        assertEquals(1, adapted.roots.size(), "expected exactly one itinerary");
        return adapted.roots.get(0);
    }

    private NewCleartripResponse twoLegResponse() {
        NewCleartripResponse r = new NewCleartripResponse();
        r.flights = new HashMap<>();
        r.flights.put(LEG1, flight("QP", "AMD", "2026-09-06T04:50:00.000+05:30",
                "BOM", "2026-09-06T06:15:00.000+05:30", 1, 25));
        r.flights.put(LEG2, flight("QP", "BOM", "2026-09-06T13:05:00.000+05:30",
                "GOX", "2026-09-06T14:30:00.000+05:30", 1, 25));
        r.fares = new LinkedHashMap<>();
        r.fares.put("F", fare(List.of(LEG1, LEG2), 8242.0, 6339.0));
        return r;
    }

    private NewFlight flight(String airline, String depCode, String depIso,
                             String arrCode, String arrIso, int hh, int mm) {
        NewFlight f = new NewFlight();
        f.airlineCode = airline;
        f.departure = endpoint(depCode, depIso);
        f.arrival = endpoint(arrCode, arrIso);
        f.duration = new NewDuration();
        f.duration.hh = hh;
        f.duration.mm = mm;
        return f;
    }

    private NewEndpoint endpoint(String code, String iso) {
        NewEndpoint e = new NewEndpoint();
        e.airport = new NewAirport();
        e.airport.code = code;
        e.airport.time = iso;
        return e;
    }

    /** One fare whose BF + TAX components sum to {@code total}, mirroring the supplier. */
    private NewFare fare(List<String> flightIds, double total, double baseFare) {
        NewFare fare = new NewFare();
        fare.fareId = "REGULAR__06/09/2026__QP^QP__AMD_GOX__SAVER";
        fare.pricing = new NewFarePricing();
        fare.pricing.perAdultPricing = new NewPricingDetail();
        fare.pricing.perAdultPricing.totalPrice = total;

        NewPaxFare adt = new NewPaxFare();
        adt.paxType = "ADT";
        adt.paxCount = 1;
        adt.priceComponents = new ArrayList<>();
        adt.priceComponents.add(component("BF", baseFare));
        adt.priceComponents.add(component("TAX", total - baseFare));

        NewSubTravelOptionFare sto = new NewSubTravelOptionFare();
        sto.paxFare = List.of(adt);
        sto.flightFare = new ArrayList<>();
        for (String id : flightIds) {
            NewFlightFare ff = new NewFlightFare();
            ff.flightId = id;
            ff.identifiers = new NewFlightIdentifiers();
            ff.identifiers.availableSeatCount = 5;
            sto.flightFare.add(ff);
        }
        fare.subTravelOptionFare = List.of(sto);
        return fare;
    }

    private NewPriceComponent component(String category, double amount) {
        NewPriceComponent c = new NewPriceComponent();
        c.category = category;
        c.amount = amount;
        c.currency = "INR";
        return c;
    }
}
