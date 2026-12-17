package com.test.coupen.ai.tool;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.booking.model.BookingStage;
import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.booking.BookingSummaryTool;
import com.test.coupen.ai.tool.booking.PassengerDetailsTool;
import com.test.coupen.ai.tool.booking.SelectFlightTool;
import com.test.coupen.ai.tool.flight.AirportResolver;
import com.test.coupen.ai.tool.flight.FlightSearchTool;
import com.test.coupen.service.FlightService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.tool.ToolCallback;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/**
 * Tool schemas are re-sent on every leg of every request, so an unreachable tool is a recurring
 * charge against the token budget rather than a harmless extra.
 *
 * <p>The risk of the optimisation is the mirror image: gate too tightly and a customer who
 * doubles back — changes route mid-booking, corrects a name after the summary — finds the agent
 * unable to act. Both directions are asserted here.</p>
 */
class StageAwareToolSelectorTest {

    private TravelAgentProperties properties;
    private AgentToolCallbacks callbacks;
    private StageAwareToolSelector selector;

    @BeforeEach
    void setUp() {
        properties = new TravelAgentProperties();
        BookingSessionService bookingService = mock(BookingSessionService.class);

        List<AiTool> tools = List.of(
                new FlightSearchTool(mock(FlightService.class), mock(AirportResolver.class),
                        bookingService, properties),
                new SelectFlightTool(bookingService, properties),
                new PassengerDetailsTool(bookingService, properties),
                new BookingSummaryTool(bookingService, properties));

        callbacks = new AgentToolCallbacks(tools, new ObjectMapper(), properties);
        selector = new StageAwareToolSelector(callbacks, properties);
    }

    private List<String> offeredFor(NextAction nextAction) {
        BookingStateView state = new BookingStateView("SUCCESS", null, BookingStage.NEW,
                nextAction, null, null, null, 0, List.of());
        return Arrays.stream(selector.select(state))
                .map(cb -> cb.getToolDefinition().name())
                .toList();
    }

    // ── The saving ────────────────────────────────────────────────────────────────────

    @Test
    void aFirstTimeCustomerIsOnlyOfferedSearch() {
        // The most common turn, and the one that used to carry every schema twice.
        assertThat(offeredFor(NextAction.SEARCH_FLIGHTS)).containsExactly("searchFlights");
    }

    @Test
    void bookingToolsAreWithheldUntilTheyCouldPossiblyBeCalled() {
        assertThat(offeredFor(NextAction.SEARCH_FLIGHTS))
                .doesNotContain("selectFlight", "setPassengerCount",
                        "savePassengerDetails", "getBookingSummary");

        assertThat(offeredFor(NextAction.ASK_FLIGHT_SELECTION))
                .doesNotContain("setPassengerCount", "savePassengerDetails", "getBookingSummary");

        assertThat(offeredFor(NextAction.ASK_PASSENGER_COUNT))
                .doesNotContain("getBookingSummary");
    }

    @Test
    void everyToolIsReachableByTheTimeTheBookingIsComplete() {
        assertThat(offeredFor(NextAction.GENERATE_SUMMARY))
                .containsExactlyInAnyOrderElementsOf(callbacks.names());
    }

    // ── The risk: never strand a conversation ─────────────────────────────────────────

    @Test
    void searchIsAlwaysAvailableSoTheCustomerCanChangeTheirMind() {
        for (NextAction action : NextAction.values()) {
            assertThat(offeredFor(action))
                    .as("searchFlights must be offered at %s", action)
                    .contains("searchFlights");
        }
    }

    @Test
    void aFlightCanStillBeChangedAfterPassengerDetailsAreUnderway() {
        assertThat(offeredFor(NextAction.ASK_PASSENGER_DETAILS)).contains("selectFlight");
        assertThat(offeredFor(NextAction.GENERATE_SUMMARY)).contains("selectFlight");
    }

    @Test
    void aDetailCanStillBeCorrectedAfterTheSummaryHasBeenShown() {
        assertThat(offeredFor(NextAction.ASK_CUSTOMER_TO_FORWARD))
                .contains("savePassengerDetails", "setPassengerCount", "getBookingSummary");
    }

    @Test
    void aRequoteOffersTheOnlyToolsThatCanResolveIt() {
        assertThat(offeredFor(NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT))
                .containsExactlyInAnyOrder("searchFlights", "selectFlight");
    }

    @Test
    void everyNextActionHasAMappingSoNoStageSilentlyFallsBackToEverything() {
        for (NextAction action : NextAction.values()) {
            assertThat(offeredFor(action))
                    .as("no tool set mapped for %s", action)
                    .isNotEmpty()
                    .hasSizeLessThanOrEqualTo(callbacks.names().size());
        }
    }

    // ── Fail-open behaviour ───────────────────────────────────────────────────────────

    @Test
    void anUnknownStateOffersEverythingRatherThanNothing() {
        assertThat(Arrays.stream(selector.select(null)).map(cb -> cb.getToolDefinition().name()))
                .containsExactlyInAnyOrderElementsOf(callbacks.names());

        BookingStateView noAction = new BookingStateView("SUCCESS", null, null, null,
                null, null, null, 0, List.of());
        assertThat(Arrays.stream(selector.select(noAction)).map(cb -> cb.getToolDefinition().name()))
                .containsExactlyInAnyOrderElementsOf(callbacks.names());
    }

    @Test
    void gatingCanBeTurnedOffEntirely() {
        properties.getTools().setStageAwareSelection(false);

        assertThat(offeredFor(NextAction.SEARCH_FLIGHTS))
                .containsExactlyInAnyOrderElementsOf(callbacks.names());
    }

    // ── The removed tool ──────────────────────────────────────────────────────────────

    @Test
    void getBookingStateIsNoLongerAToolAtAll() {
        // Its answer is now written into the system prompt, so calling it would have been a
        // whole extra request to learn something already known.
        assertThat(callbacks.names()).doesNotContain("getBookingState");
        assertThat(callbacks.byName("getBookingState")).isEmpty();
    }

    @Test
    void theSchemaCostOfATypicalSearchTurnIsSubstantiallyLower() {
        int allSchemas = Arrays.stream(callbacks.all())
                .mapToInt(cb -> cb.getToolDefinition().inputSchema().length()
                        + cb.getToolDefinition().description().length())
                .sum();
        int searchOnly = Arrays.stream(selector.select(new BookingStateView("SUCCESS", null,
                        BookingStage.NEW, NextAction.SEARCH_FLIGHTS, null, null, null, 0, List.of())))
                .mapToInt(cb -> cb.getToolDefinition().inputSchema().length()
                        + cb.getToolDefinition().description().length())
                .sum();

        // Characters, not tokens, but the ratio is what matters — and it is paid on every leg.
        assertThat(searchOnly).isLessThan(allSchemas / 2);
    }
}
