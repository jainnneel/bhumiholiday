package com.test.coupen.ai.tool;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.config.TravelAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Offers only the tools the booking can actually use right now.
 *
 * <p>Selection keys off {@link NextAction}, which {@code DefaultBookingSessionService} already
 * computes — the same value that tells the model what to ask next also tells us what it could
 * possibly need to call. No new state, no duplicated rules.</p>
 *
 * <h2>Deliberately generous</h2>
 * <p>The sets are supersets of the strictly-required tool, because a customer does not move
 * through the flow in a straight line. {@code searchFlights} is always offered — someone can
 * change their mind about the route at any point — and {@code selectFlight} stays available for
 * the whole booking so a customer can switch flights after giving passenger names. Gating too
 * tightly would save a few tokens and strand real conversations.</p>
 *
 * <p>Falls open: an unrecognised or absent state offers everything, so a gap in these rules
 * degrades to the previous behaviour rather than to a mute agent.</p>
 */
@Component
public class StageAwareToolSelector implements ToolSelector {

    private static final Logger log = LoggerFactory.getLogger(StageAwareToolSelector.class);

    static final String SEARCH_FLIGHTS = "searchFlights";
    static final String SELECT_FLIGHT = "selectFlight";
    static final String SET_PASSENGER_COUNT = "setPassengerCount";
    static final String SAVE_PASSENGER_DETAILS = "savePassengerDetails";
    static final String GET_BOOKING_SUMMARY = "getBookingSummary";

    /** Every tool from the point it becomes reachable onwards, keyed by the pending action. */
    private static final Map<NextAction, List<String>> BY_NEXT_ACTION = Map.of(
            NextAction.SEARCH_FLIGHTS,
            List.of(SEARCH_FLIGHTS),

            NextAction.ASK_FLIGHT_SELECTION,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT),

            // The fare no longer matches the head count; only a fresh search can move this on.
            NextAction.RESEARCH_FOR_NEW_PASSENGER_COUNT,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT),

            NextAction.ASK_PASSENGER_COUNT,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT, SET_PASSENGER_COUNT),

            NextAction.ASK_PASSENGER_DETAILS,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT, SET_PASSENGER_COUNT, SAVE_PASSENGER_DETAILS),

            NextAction.GENERATE_SUMMARY,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT, SET_PASSENGER_COUNT, SAVE_PASSENGER_DETAILS,
                    GET_BOOKING_SUMMARY),

            // Summary shown; the customer may still correct a detail and ask for it again.
            NextAction.ASK_CUSTOMER_TO_FORWARD,
            List.of(SEARCH_FLIGHTS, SELECT_FLIGHT, SET_PASSENGER_COUNT, SAVE_PASSENGER_DETAILS,
                    GET_BOOKING_SUMMARY));

    private final AgentToolCallbacks toolCallbacks;
    private final TravelAgentProperties properties;

    public StageAwareToolSelector(AgentToolCallbacks toolCallbacks,
                                  TravelAgentProperties properties) {
        this.toolCallbacks = toolCallbacks;
        this.properties = properties;
    }

    @Override
    public ToolCallback[] select(BookingStateView state) {
        if (!properties.getTools().isStageAwareSelection()) {
            return toolCallbacks.all();
        }

        NextAction nextAction = state == null ? null : state.nextAction();
        List<String> names = nextAction == null ? null : BY_NEXT_ACTION.get(nextAction);

        if (names == null) {
            log.debug("No tool set mapped for nextAction={} — offering all tools", nextAction);
            return toolCallbacks.all();
        }

        ToolCallback[] selected = toolCallbacks.resolve(names);
        log.debug("Tool selection | nextAction={} offered={}/{}",
                nextAction, selected.length, toolCallbacks.names().size());
        return selected;
    }
}
