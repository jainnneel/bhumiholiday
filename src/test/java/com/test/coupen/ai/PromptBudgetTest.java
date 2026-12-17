package com.test.coupen.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.booking.model.BookingStage;
import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.NextAction;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.model.AgentTurn;
import com.test.coupen.ai.model.ChatMessage;
import com.test.coupen.ai.prompt.TravelAgentSystemPromptProvider;
import com.test.coupen.ai.tool.AgentToolCallbacks;
import com.test.coupen.ai.tool.AiTool;
import com.test.coupen.ai.tool.StageAwareToolSelector;
import com.test.coupen.ai.tool.booking.BookingSummaryTool;
import com.test.coupen.ai.tool.booking.PassengerDetailsTool;
import com.test.coupen.ai.tool.booking.SelectFlightTool;
import com.test.coupen.ai.tool.flight.AirportResolver;
import com.test.coupen.ai.tool.flight.FlightSearchTool;
import com.test.coupen.service.FlightService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.core.io.ClassPathResource;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/**
 * Guards the fixed per-request overhead against creeping back up.
 *
 * <p>Groq's free tier allows 12,000 tokens per minute, counted across every request. A
 * tool-calling turn is at least two full requests, each re-sending the system prompt and the tool
 * schemas — so a hundred tokens added to the prompt costs two hundred per customer message. Left
 * ungoverned, that is how an agent quietly becomes unusable on a rate-limited tier.</p>
 *
 * <p>Budgets are in characters and converted at roughly four characters per token. That is an
 * approximation, but the point is to catch a doubling, not to bill anyone. Real usage is logged
 * per turn by {@code TravelAgentChatService}.</p>
 */
class PromptBudgetTest {

    private static final int CHARS_PER_TOKEN = 4;

    /** Current: ~2,180 tokens. Headroom for edits, tight enough to catch a new section. */
    private static final int SYSTEM_PROMPT_TOKEN_BUDGET = 2_600;

    /** Current: ~357 tokens. The most common turn, and the one paid most often. */
    private static final int SEARCH_TURN_TOOL_TOKEN_BUDGET = 500;

    /** Current: ~1,112 tokens, only reached once a booking is nearly complete. */
    private static final int MAX_TURN_TOOL_TOKEN_BUDGET = 1_400;

    private TravelAgentProperties properties;
    private AgentToolCallbacks callbacks;
    private StageAwareToolSelector selector;
    private TravelAgentSystemPromptProvider promptProvider;

    @BeforeEach
    void setUp() {
        properties = new TravelAgentProperties();
        BookingSessionService booking = mock(BookingSessionService.class);

        List<AiTool> tools = List.of(
                new FlightSearchTool(mock(FlightService.class), mock(AirportResolver.class),
                        booking, properties),
                new SelectFlightTool(booking, properties),
                new PassengerDetailsTool(booking, properties),
                new BookingSummaryTool(booking, properties));

        callbacks = new AgentToolCallbacks(tools, new ObjectMapper(), properties);
        selector = new StageAwareToolSelector(callbacks, properties);
        promptProvider = new TravelAgentSystemPromptProvider(
                new ClassPathResource("prompts/travel-agent-system.st"), properties);
    }

    private int approxTokens(String text) {
        return text.length() / CHARS_PER_TOKEN;
    }

    private int approxTokens(ToolCallback[] toolCallbacks) {
        return Arrays.stream(toolCallbacks)
                .mapToInt(cb -> cb.getToolDefinition().name().length()
                        + cb.getToolDefinition().description().length()
                        + cb.getToolDefinition().inputSchema().length())
                .sum() / CHARS_PER_TOKEN;
    }

    private BookingStateView stateAt(NextAction action) {
        return new BookingStateView("SUCCESS", null, BookingStage.NEW, action,
                null, null, null, 0, List.of());
    }

    @Test
    void theSystemPromptStaysWithinBudget() {
        String prompt = promptProvider.render(new AgentTurn(
                new ChatMessage("c", "WHATSAPP", "91", "Neel", "hi", "m1", Instant.now()),
                stateAt(NextAction.SEARCH_FLIGHTS)));

        assertThat(approxTokens(prompt))
                .as("system prompt is re-sent on every leg of every request")
                .isLessThan(SYSTEM_PROMPT_TOKEN_BUDGET);
    }

    @Test
    void theMostCommonTurnCarriesOnlyTheToolItNeeds() {
        assertThat(approxTokens(selector.select(stateAt(NextAction.SEARCH_FLIGHTS))))
                .isLessThan(SEARCH_TURN_TOOL_TOKEN_BUDGET);
    }

    @Test
    void evenTheHeaviestTurnStaysWithinBudget() {
        for (NextAction action : NextAction.values()) {
            assertThat(approxTokens(selector.select(stateAt(action))))
                    .as("tool schemas at %s", action)
                    .isLessThan(MAX_TURN_TOOL_TOKEN_BUDGET);
        }
    }

    @Test
    void gatingRemovesMostOfTheToolCostFromASearchTurn() {
        int gated = approxTokens(selector.select(stateAt(NextAction.SEARCH_FLIGHTS)));
        int ungated = approxTokens(callbacks.all());

        assertThat(gated)
                .as("a search turn should cost well under half of every schema")
                .isLessThan(ungated / 2);
    }

    @Test
    void theChatMemoryWindowStaysSmall() {
        // Every retained message is re-sent on every leg. Booking facts live in Postgres and are
        // restated in the prompt, so the transcript only needs recent conversational context.
        assertThat(properties.getMemory().getMaxMessages())
                .as("memory window drives per-request cost directly")
                .isLessThanOrEqualTo(10);
    }
}
