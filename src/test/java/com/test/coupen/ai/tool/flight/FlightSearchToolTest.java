package com.test.coupen.ai.tool.flight;

import com.test.coupen.ai.booking.model.FlightOfferSnapshot;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.ToolConversation;
import com.test.coupen.service.FlightService;
import com.test.coupen.service.ResponseDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ToolContext;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FlightSearchToolTest {

    private FlightService flightService;
    private AirportResolver airportResolver;
    private BookingSessionService bookingSessionService;
    private FlightSearchTool tool;
    private TravelAgentProperties properties;
    private ToolContext toolContext;

    /** Captures what the search tool asked the booking service to persist. */
    private final AtomicReference<Boolean> recordedPassengerCountStated = new AtomicReference<>();

    private static final Airport DEL =
            new Airport("DEL", "Delhi", "Delhi, IN - Indira Gandhi International Airport (DEL)");
    private static final Airport GOI =
            new Airport("GOI", "Goa", "Goa, IN - Dabolim Airport (GOI)");

    @BeforeEach
    void setUp() throws IOException {
        flightService = mock(FlightService.class);
        airportResolver = mock(AirportResolver.class);
        bookingSessionService = mock(BookingSessionService.class);
        properties = new TravelAgentProperties();
        tool = new FlightSearchTool(flightService, airportResolver, bookingSessionService, properties);
        toolContext = new ToolContext(Map.of(ToolConversation.CONVERSATION_ID, "whatsapp:91999"));

        when(airportResolver.resolve("Delhi")).thenReturn(Optional.of(DEL));
        when(airportResolver.resolve("Goa")).thenReturn(Optional.of(GOI));

        // Stand in for the real service: assign sequential ids from 101, as it does.
        when(bookingSessionService.recordOffers(anyString(), anyList(), anyBoolean()))
                .thenAnswer(invocation -> {
                    recordedPassengerCountStated.set(invocation.getArgument(2));
                    List<FlightOfferSnapshot> offers = invocation.getArgument(1);
                    Instant now = Instant.now();
                    List<FlightOfferSnapshot> assigned = new ArrayList<>();
                    int id = 101;
                    for (FlightOfferSnapshot o : offers) {
                        assigned.add(new FlightOfferSnapshot(id++, o.airline(), o.airlineCode(),
                                o.originCity(), o.destinationCity(), o.departureDate(),
                                o.departureTime(), o.arrivalTime(), o.duration(), o.stops(),
                                o.seatsLeft(), o.baseFare(), o.taxesAndFees(),
                                o.totalBeforeCoupon(), o.grandTotal(), o.pricePerAdult(),
                                o.pricedForAdults(), o.pricedForChildren(), o.pricedForInfants(), now));
                    }
                    return assigned;
                });
    }

    private String tomorrow() {
        return LocalDate.now(ZoneId.of(properties.getTimezone())).plusDays(1).toString();
    }

    @Test
    void returnsCheapestFirstAndPassesProviderLabelsThrough() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(
                        row("IndiGo", "6E", "08:15", "10:35", "2h 20m (Non stop)", 0, "6800.0", "6800.0", "6800.0"),
                        row("SpiceJet", "SG", "19:00", "21:30", "2h 30m (Non stop)", 0, "4250.0", "4250.0", "4250.0")));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.SUCCESS, result.status());
        assertEquals(2, result.options().size());
        assertEquals("SpiceJet", result.options().get(0).airline());
        assertEquals(new BigDecimal("4250.00"), result.options().get(0).totalPayablePrice());
        assertEquals("Delhi", result.origin());
        assertEquals("Goa", result.destination());

        // The provider label — not the IATA code — must reach getData(); it parses both out of it.
        verify(flightService).getData(eq("DEL"), eq("GOI"), eq(DEL.label()), eq(GOI.label()),
                eq(tomorrow()), eq(1), eq(0), eq(0), eq("null"));
    }

    @Test
    void quotesDiscountedPriceWhenCouponApplied() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(
                        row("IndiGo", "6E", "08:15", "10:35", "2h 20m (Non stop)", 0, "6800.0", "5900.0", "6800.0")));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, "SAVE10", toolContext);

        assertEquals(new BigDecimal("6800.00"), result.options().get(0).totalPrice());
        assertEquals(new BigDecimal("5900.00"), result.options().get(0).totalPayablePrice());
        verify(flightService).getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), eq("SAVE10"));
    }

    @Test
    void rejectsPastDateWithoutCallingSearch() throws IOException {
        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", "2020-01-01", 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.VALIDATION_ERROR, result.status());
        verify(flightService, never()).getData(any(), any(), any(), any(), any(),
                anyInt(), anyInt(), anyInt(), any());
    }

    @Test
    void rejectsUnparseableDate() throws IOException {
        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", "next friday", 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.VALIDATION_ERROR, result.status());
        verify(flightService, never()).getData(any(), any(), any(), any(), any(),
                anyInt(), anyInt(), anyInt(), any());
    }

    @Test
    void rejectsMoreInfantsThanAdults() {
        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 2, null, toolContext);
        assertEquals(FlightSearchResult.Status.VALIDATION_ERROR, result.status());
    }

    @Test
    void defaultsToOneAdultWhenCountsOmitted() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(row("IndiGo", "6E", "08:15", "10:35", "2h (Non stop)", 0,
                        "4250.0", "4250.0", "4250.0")));

        FlightSearchResult result = tool.searchFlights(
                "Delhi", "Goa", tomorrow(), null, null, null, null, toolContext);

        assertEquals(1, result.adults());
        verify(flightService).getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), eq(1), eq(0), eq(0), anyString());

        // The customer never said how many people are travelling, so the booking flow must
        // still ask — a defaulted single adult is not a captured passenger count.
        assertFalse(recordedPassengerCountStated.get());
    }

    @Test
    void marksPassengerCountAsStatedWhenTheCustomerGaveIt() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(row("IndiGo", "6E", "08:15", "10:35", "2h (Non stop)", 0,
                        "8500.0", "8500.0", "4250.0")));

        tool.searchFlights("Delhi", "Goa", tomorrow(), 2, 0, 0, null, toolContext);

        assertTrue(recordedPassengerCountStated.get());
    }

    @Test
    void stampsEachOptionWithASelectableFlightIdAndPointsAtSelection() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(
                        row("IndiGo", "6E", "08:15", "10:35", "2h 20m (Non stop)", 0, "6800.0", "6800.0", "6800.0"),
                        row("SpiceJet", "SG", "19:00", "21:30", "2h 30m (Non stop)", 0, "4250.0", "4250.0", "4250.0")));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        // Cheapest first, and ids are assigned in the order the customer sees them.
        assertEquals(101, result.options().get(0).flightId());
        assertEquals("SpiceJet", result.options().get(0).airline());
        assertEquals(102, result.options().get(1).flightId());
        assertEquals(NextAction.ASK_FLIGHT_SELECTION, result.nextAction());
    }

    @Test
    void carriesTheSupplierFareSplitOntoTheSnapshot() throws IOException {
        ResponseDto dto = row("IndiGo", "6E", "08:15", "10:35", "2h (Non stop)", 0,
                "5000.0", "5000.0", "5000.0");
        dto.setBaseFareTotal(4200.0);
        dto.setTaxesTotal(800.0);
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(dto));

        tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        var captor = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(bookingSessionService).recordOffers(anyString(), captor.capture(), anyBoolean());
        FlightOfferSnapshot snapshot = (FlightOfferSnapshot) captor.getValue().get(0);

        assertEquals(new BigDecimal("4200.00"), snapshot.baseFare());
        assertEquals(new BigDecimal("800.00"), snapshot.taxesAndFees());
        assertEquals(new BigDecimal("5000.00"), snapshot.grandTotal());
    }

    @Test
    void omitsTheFareSplitEntirelyWhenTheSupplierDidNotReportABaseFare() throws IOException {
        // Split unavailable → both fields null, so the summary shows only the total rather
        // than a fabricated breakdown.
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(row("IndiGo", "6E", "08:15", "10:35", "2h (Non stop)", 0,
                        "5000.0", "5000.0", "5000.0")));

        tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        var captor = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(bookingSessionService).recordOffers(anyString(), captor.capture(), anyBoolean());
        FlightOfferSnapshot snapshot = (FlightOfferSnapshot) captor.getValue().get(0);

        assertNull(snapshot.baseFare());
        assertNull(snapshot.taxesAndFees());
        assertEquals(new BigDecimal("5000.00"), snapshot.grandTotal());
    }

    @Test
    void unknownCityAsksTheCustomerInsteadOfSearching() throws IOException {
        when(airportResolver.resolve("Atlantis")).thenReturn(Optional.empty());

        FlightSearchResult result = tool.searchFlights("Atlantis", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.VALIDATION_ERROR, result.status());
        assertTrue(result.message().contains("Atlantis"));
        verify(flightService, never()).getData(any(), any(), any(), any(), any(),
                anyInt(), anyInt(), anyInt(), any());
        // Nothing was quoted, so nothing may be recorded as selectable.
        verify(bookingSessionService, never()).recordOffers(anyString(), anyList(), anyBoolean());
    }

    @Test
    void upstreamFailureReturnsTheCustomerSafeFallback() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenThrow(new IOException("supplier down"));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.UPSTREAM_ERROR, result.status());
        assertEquals(properties.getFallbackMessage(), result.message());
    }

    @Test
    void emptyInventoryIsDistinctFromFailure() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of());

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(FlightSearchResult.Status.NO_RESULTS, result.status());
        assertEquals(0, result.totalOptionsFound());
    }

    @Test
    void dropsRowsWithUnparseablePricesRatherThanQuotingZero() throws IOException {
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(
                        row("IndiGo", "6E", "08:15", "10:35", "2h (Non stop)", 0, null, null, null),
                        row("Vistara", "UK", "12:00", "14:20", "2h 20m (Non stop)", 0,
                                "5100.0", "5100.0", "5100.0")));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(1, result.options().size());
        assertEquals("Vistara", result.options().get(0).airline());
    }

    @Test
    void unknownCarrierCodeFallsBackToTheCodeInsteadOfNull() throws IOException {
        ResponseDto dto = row(null, "[ZZ]", "08:15", "10:35", "2h (Non stop)", 0,
                "4250.0", "4250.0", "4250.0");
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(dto));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals("[ZZ]", result.options().get(0).airline());
        assertNull(result.options().get(0).seatsLeft());
    }

    @Test
    void capsTheNumberOfOptionsHandedToTheModel() throws IOException {
        properties.getFlight().setMaxOptionsReturned(2);
        when(flightService.getData(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyInt(), anyInt(), anyInt(), anyString()))
                .thenReturn(List.of(
                        row("A", "AA", "08:00", "10:00", "2h", 0, "9000.0", "9000.0", "9000.0"),
                        row("B", "BB", "09:00", "11:00", "2h", 0, "7000.0", "7000.0", "7000.0"),
                        row("C", "CC", "10:00", "12:00", "2h", 0, "5000.0", "5000.0", "5000.0")));

        FlightSearchResult result = tool.searchFlights("Delhi", "Goa", tomorrow(), 1, 0, 0, null, toolContext);

        assertEquals(2, result.options().size());
        assertEquals(3, result.totalOptionsFound());
        assertEquals("C", result.options().get(0).airline());
    }

    private ResponseDto row(String airline, String code, String dep, String arr, String duration,
                            int stops, String price, String discPrice, String perPerson) {
        ResponseDto dto = new ResponseDto();
        dto.setFlightName(airline);
        dto.setAirCode(code);
        dto.setFromTime(dep);
        dto.setToTime(arr);
        dto.setDuration(duration);
        dto.setStops(stops);
        dto.setPrice(price);
        dto.setDiscPrice(discPrice);
        dto.setPerPerson(perPerson);
        return dto;
    }
}
