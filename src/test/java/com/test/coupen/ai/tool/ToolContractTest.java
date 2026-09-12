package com.test.coupen.ai.tool;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.booking.BookingSummaryTool;
import com.test.coupen.ai.tool.booking.PassengerDetailsTool;
import com.test.coupen.ai.tool.booking.SelectFlightTool;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.support.ToolCallbacks;
import org.springframework.ai.tool.ToolCallback;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Pins the contract between our tools and Spring AI's tool-calling machinery.
 *
 * <p>The booking tools rely on {@code ToolContext} carrying the conversation id out of band. If
 * Spring AI ever exposed that parameter in the generated JSON schema, the model — and therefore
 * customer text — could choose whose booking a tool reads. That would be a cross-customer data
 * leak, so it is asserted rather than assumed.</p>
 */
class ToolContractTest {

    private final BookingSessionService bookingSessionService = mock(BookingSessionService.class);
    private final TravelAgentProperties properties = new TravelAgentProperties();

    private ToolCallback callbackFor(String name, Object... tools) {
        return Arrays.stream(ToolCallbacks.from(tools))
                .filter(cb -> cb.getToolDefinition().name().equals(name))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Tool not registered: " + name));
    }

    @Test
    void conversationIdIsNeverPartOfTheSchemaTheModelSees() {
        List<ToolCallback> callbacks = List.of(
                callbackFor("selectFlight", new SelectFlightTool(bookingSessionService, properties)),
                callbackFor("setPassengerCount", new PassengerDetailsTool(bookingSessionService, properties)),
                callbackFor("savePassengerDetails", new PassengerDetailsTool(bookingSessionService, properties)),
                callbackFor("getBookingSummary", new BookingSummaryTool(bookingSessionService, properties)));

        for (ToolCallback callback : callbacks) {
            String schema = callback.getToolDefinition().inputSchema();
            assertThat(schema)
                    .as("schema for %s must not expose the conversation id or the context object",
                            callback.getToolDefinition().name())
                    .doesNotContain("toolContext")
                    .doesNotContain("conversationId");
        }
    }

    @Test
    void businessParametersStillAppearInTheSchema() {
        String schema = callbackFor("selectFlight",
                new SelectFlightTool(bookingSessionService, properties))
                .getToolDefinition().inputSchema();

        assertThat(schema).contains("flightId");
    }

    @Test
    void passengerRecordsAreDescribedAsAnArrayOfObjects() {
        String schema = callbackFor("savePassengerDetails",
                new PassengerDetailsTool(bookingSessionService, properties))
                .getToolDefinition().inputSchema();

        assertThat(schema).contains("passengers").contains("position")
                .contains("fullName").contains("email").contains("array");
    }

    @Test
    void theConversationIdReachesTheServiceFromToolContext() {
        SelectFlightTool tool = new SelectFlightTool(bookingSessionService, properties);
        when(bookingSessionService.selectFlight(eq("whatsapp:919876543210"), anyInt()))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 101,
                        "IndiGo Delhi->Goa", 1, 0, List.of()));

        ToolCallback callback = callbackFor("selectFlight", tool);
        String result = callback.call("{\"flightId\":101}",
                new ToolContext(Map.of(ToolConversation.CONVERSATION_ID, "whatsapp:919876543210")));

        assertThat(result).contains("101");
        verify(bookingSessionService).selectFlight("whatsapp:919876543210", 101);
    }

    @Test
    void aToolInvokedWithoutAConversationFailsLoudlyRatherThanGuessing() {
        assertThrows(IllegalStateException.class,
                () -> ToolConversation.conversationId(new ToolContext(Map.of())));
        assertThrows(IllegalStateException.class,
                () -> ToolConversation.conversationId(null));
    }

    @Test
    void savePassengerDetailsAcceptsWhatTheModelExtracted() {
        PassengerDetailsTool tool = new PassengerDetailsTool(bookingSessionService, properties);
        when(bookingSessionService.savePassengerDetails(eq("whatsapp:91999"), anyList()))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 101,
                        "IndiGo Delhi->Goa", 2, 2, List.of()));

        ToolCallback callback = callbackFor("savePassengerDetails", tool);
        callback.call("""
                {"passengers":[
                  {"position":1,"fullName":"Neel Jain","email":"neel@gmail.com"},
                  {"position":2,"fullName":"Rahul Sharma"}]}
                """, new ToolContext(Map.of(ToolConversation.CONVERSATION_ID, "whatsapp:91999")));

        verify(bookingSessionService).savePassengerDetails(eq("whatsapp:91999"), anyList());
    }
}
