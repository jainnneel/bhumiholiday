package com.test.coupen.ai.tool.flight;

import com.test.coupen.ai.booking.model.NextAction;

import java.util.List;

/**
 * Envelope handed back to the LLM by {@link FlightSearchTool}.
 *
 * <p>Failures are returned as data rather than thrown, so the model can turn them into a
 * sentence for the customer instead of the whole turn collapsing. {@link #message} is
 * pre-written, customer-safe copy — the system prompt instructs the model to relay it as-is
 * whenever {@link #status} is not {@code SUCCESS}.</p>
 */
public record FlightSearchResult(
        Status status,
        String message,
        String origin,
        String destination,
        String departureDate,
        Integer adults,
        Integer children,
        Integer infants,
        String currency,
        Integer totalOptionsFound,
        List<FlightOption> options,
        /**
         * What the agent should do once it has presented these options. On success this is
         * {@link NextAction#ASK_FLIGHT_SELECTION} — the flow continues into booking rather than
         * ending at a list of flights.
         */
        NextAction nextAction
) {

    public enum Status {
        /** Options found; {@link #options} is populated, cheapest first. */
        SUCCESS,
        /** Search ran fine but the route/date has no inventory. */
        NO_RESULTS,
        /** The model supplied something unusable (bad date, unknown city, too many passengers). */
        VALIDATION_ERROR,
        /** Downstream supplier or network failure. */
        UPSTREAM_ERROR
    }

    public static FlightSearchResult validationError(String message) {
        return new FlightSearchResult(Status.VALIDATION_ERROR, message,
                null, null, null, null, null, null, null, 0, List.of(), null);
    }

    public static FlightSearchResult upstreamError(String message) {
        return new FlightSearchResult(Status.UPSTREAM_ERROR, message,
                null, null, null, null, null, null, null, 0, List.of(), null);
    }
}
