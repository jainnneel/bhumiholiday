package com.test.coupen.ai.tool.flight;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.service.FlightService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The label produced here is fed verbatim into {@code FlightService.getData}, which indexes
 * into it by character position. These tests pin that contract.
 */
class CleartripAirportResolverTest {

    private FlightService flightService;
    private CleartripAirportResolver resolver;

    @BeforeEach
    void setUp() {
        flightService = mock(FlightService.class);
        resolver = new CleartripAirportResolver(
                flightService, new ObjectMapper(), new TravelAgentProperties());
    }

    @Test
    void resolvesCityNameToProviderLabel() throws IOException {
        when(flightService.getFlightResult(anyString())).thenReturn("""
                [{"k":"DEL","v":"Delhi, IN - Indira Gandhi International Airport (DEL)"}]
                """);

        Airport airport = resolver.resolve("Delhi").orElseThrow();

        assertEquals("DEL", airport.iataCode());
        assertEquals("Delhi", airport.cityName());
        assertEquals("Delhi, IN - Indira Gandhi International Airport (DEL)", airport.label());
    }

    @Test
    void prefersExactIataMatchWhenCustomerTypedACode() throws IOException {
        when(flightService.getFlightResult(anyString())).thenReturn("""
                [{"k":"BOM","v":"Mumbai, IN - Chhatrapati Shivaji (BOM)"},
                 {"k":"GOI","v":"Goa, IN - Dabolim (GOI)"}]
                """);

        assertEquals("GOI", resolver.resolve("GOI").orElseThrow().iataCode());
    }

    @Test
    void discardsLabelsThatWouldBreakDownstreamParsing() throws IOException {
        // No parentheses and no comma: getData() would throw StringIndexOutOfBounds on this.
        when(flightService.getFlightResult(anyString())).thenReturn("""
                [{"k":"XXX","v":"Somewhere Airport"}]
                """);

        assertTrue(resolver.resolve("Somewhere").isEmpty());
    }

    @Test
    void returnsEmptyWhenProviderHasNoMatches() throws IOException {
        when(flightService.getFlightResult(anyString())).thenReturn("[]");

        assertTrue(resolver.resolve("Atlantis").isEmpty());
    }

    @Test
    void surfacesMalformedProviderResponseAsIoException() throws IOException {
        when(flightService.getFlightResult(anyString())).thenReturn("<html>rate limited</html>");

        assertThrows(IOException.class, () -> resolver.resolve("Delhi"));
    }

    @Test
    void cachesResolvedAirportsCaseInsensitively() throws IOException {
        when(flightService.getFlightResult(anyString())).thenReturn("""
                [{"k":"DEL","v":"Delhi, IN - Indira Gandhi International Airport (DEL)"}]
                """);

        resolver.resolve("Delhi");
        Optional<Airport> second = resolver.resolve("  delhi ");

        assertEquals("DEL", second.orElseThrow().iataCode());
        verify(flightService, times(1)).getFlightResult(anyString());
    }

    @Test
    void blankKeywordShortCircuits() throws IOException {
        assertTrue(resolver.resolve("   ").isEmpty());
        verify(flightService, times(0)).getFlightResult(anyString());
    }
}
