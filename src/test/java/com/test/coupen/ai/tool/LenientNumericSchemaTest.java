package com.test.coupen.ai.tool;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.booking.PassengerDetailsTool;
import com.test.coupen.ai.tool.booking.SelectFlightTool;
import com.test.coupen.ai.tool.flight.AirportResolver;
import com.test.coupen.ai.tool.flight.FlightSearchTool;
import com.test.coupen.service.FlightService;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.support.ToolCallbacks;
import org.springframework.ai.tool.ToolCallback;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Regression cover for the Groq HTTP 400:
 *
 * <pre>
 * tool call validation failed: parameters for tool searchFlights did not match schema:
 *   `/adults`: expected integer, but got string
 * </pre>
 *
 * <p>Groq enforces the schema before the request reaches this application, so the only fix is a
 * schema that admits both forms. These tests assert the schema is widened <em>and</em> that a
 * quoted number still binds to a real Java integer.</p>
 */
class LenientNumericSchemaTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final BookingSessionService bookingSessionService = mock(BookingSessionService.class);
    private final TravelAgentProperties properties = new TravelAgentProperties();

    private ToolCallback widenedCallback(String name, Object toolObject) {
        return Arrays.stream(ToolCallbacks.from(toolObject))
                .filter(cb -> cb.getToolDefinition().name().equals(name))
                .map(cb -> (ToolCallback) new SchemaWideningToolCallback(cb, objectMapper))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Tool not registered: " + name));
    }

    private JsonNode schemaOf(ToolCallback callback) throws Exception {
        return objectMapper.readTree(callback.getToolDefinition().inputSchema());
    }

    // ── Schema shape ──────────────────────────────────────────────────────────────────

    @Test
    void integerParametersAlsoAcceptAQuotedNumber() throws Exception {
        ToolCallback callback = widenedCallback("selectFlight",
                new SelectFlightTool(bookingSessionService, properties));

        JsonNode type = schemaOf(callback).path("properties").path("flightId").path("type");

        assertThat(type.isArray()).isTrue();
        assertThat(type).extracting(JsonNode::asText).containsExactlyInAnyOrder("integer", "string");
    }

    @Test
    void passengersIsDeclaredAsAFlatArrayBecauseThatIsWhatTheModelEmits() throws Exception {
        // Regression guard. Wrapping the list in an outer object produced:
        //   HTTP 400 tool_use_failed — `/passengers`: expected object, but got array
        // Groq validates against the schema before the request reaches us, and Llama emits
        // {"passengers":[{"position":1,...}]} for a tool with this name. The schema must match
        // what the model produces, not the other way round.
        ToolCallback callback = widenedCallback("savePassengerDetails",
                new PassengerDetailsTool(bookingSessionService, properties));

        JsonNode passengers = schemaOf(callback).path("properties").path("passengers");

        assertThat(passengers.path("type").asText()).isEqualTo("array");
        assertThat(passengers.path("items").path("properties").has("position")).isTrue();
        assertThat(passengers.path("items").path("properties").has("fullName")).isTrue();
        assertThat(passengers.path("items").path("properties").has("email")).isTrue();
    }

    @Test
    void nestedArrayItemPropertiesAreWidenedToo() throws Exception {
        // savePassengerDetails takes an array of objects; `position` is nested two levels down.
        ToolCallback callback = widenedCallback("savePassengerDetails",
                new PassengerDetailsTool(bookingSessionService, properties));

        JsonNode position = schemaOf(callback)
                .path("properties").path("passengers")
                .path("items").path("properties").path("position").path("type");

        assertThat(position.isArray()).isTrue();
        assertThat(position).extracting(JsonNode::asText).contains("integer", "string");
    }

    @Test
    void stringParametersAreLeftAlone() throws Exception {
        ToolCallback callback = widenedCallback("savePassengerDetails",
                new PassengerDetailsTool(bookingSessionService, properties));

        JsonNode email = schemaOf(callback)
                .path("properties").path("passengers")
                .path("items").path("properties").path("email").path("type");

        assertThat(email.asText()).isEqualTo("string");
    }

    @Test
    void descriptionsAndRequiredFieldsSurviveTheRewrite() throws Exception {
        ToolCallback callback = widenedCallback("selectFlight",
                new SelectFlightTool(bookingSessionService, properties));
        JsonNode schema = schemaOf(callback);

        assertThat(schema.path("properties").path("flightId").path("description").asText())
                .contains("Flight ID");
        assertThat(schema.path("required")).isNotEmpty();
        assertThat(callback.getToolDefinition().description()).contains("Flight ID");
    }

    @Test
    void theConversationIdStaysOutOfTheSchemaAfterWidening() throws Exception {
        ToolCallback callback = widenedCallback("selectFlight",
                new SelectFlightTool(bookingSessionService, properties));

        assertThat(callback.getToolDefinition().inputSchema())
                .doesNotContain("toolContext")
                .doesNotContain("conversationId");
    }

    @Test
    void anUnparseableSchemaIsPassedThroughRatherThanBreakingStartup() {
        assertThat(LenientNumericSchema.widen("not json", objectMapper)).isEqualTo("not json");
        assertThat(LenientNumericSchema.widen(null, objectMapper)).isNull();
    }

    @Test
    void searchFlightsPassengerParametersAcceptTheQuotedFormGroqRejected() throws Exception {
        FlightSearchTool tool = new FlightSearchTool(
                mock(FlightService.class), mock(AirportResolver.class),
                bookingSessionService, properties);
        ToolCallback callback = widenedCallback("searchFlights", tool);
        JsonNode properties = schemaOf(callback).path("properties");

        // The exact fields Groq rejected: {"adults": "5", "children": "2"}
        for (String field : List.of("adults", "children", "infants")) {
            JsonNode type = properties.path(field).path("type");
            assertThat(type.isArray()).as("%s must accept a quoted number", field).isTrue();
            assertThat(type).extracting(JsonNode::asText).contains("integer", "string");
        }
        // Dates and cities were never the problem and must stay plain strings.
        assertThat(properties.path("departureDate").path("type").asText()).isEqualTo("string");
        assertThat(properties.path("origin").path("type").asText()).isEqualTo("string");
    }

    // ── Execution: the payload from the reported failure ──────────────────────────────

    @Test
    void aQuotedNumberBindsToARealInteger() {
        SelectFlightTool tool = new SelectFlightTool(bookingSessionService, properties);
        when(bookingSessionService.selectFlight(anyString(), eq(101)))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 101,
                        "IndiGo Delhi->Goa", 1, 0, List.of()));

        widenedCallback("selectFlight", tool).call("{\"flightId\":\"101\"}", context());

        verify(bookingSessionService).selectFlight("whatsapp:91999", 101);
    }

    @Test
    void aBareNumberStillBinds() {
        SelectFlightTool tool = new SelectFlightTool(bookingSessionService, properties);
        when(bookingSessionService.selectFlight(anyString(), eq(102)))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 102,
                        "IndiGo Delhi->Goa", 1, 0, List.of()));

        widenedCallback("selectFlight", tool).call("{\"flightId\":102}", context());

        verify(bookingSessionService).selectFlight("whatsapp:91999", 102);
    }

    @Test
    void quotedNestedNumbersBindToo() {
        PassengerDetailsTool tool = new PassengerDetailsTool(bookingSessionService, properties);
        when(bookingSessionService.savePassengerDetails(anyString(), anyList()))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 101,
                        "IndiGo Delhi->Goa", 2, 2, List.of()));

        // The exact payload Llama produced in the reported failure, quoted position included.
        widenedCallback("savePassengerDetails", tool).call("""
                {"passengers":[
                  {"position":"1","fullName":"Neel Jain","email":"Jainneel9944@yahoo.com"},
                  {"position":2,"fullName":"Rahul Sharma"}]}
                """, context());

        var captor = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(bookingSessionService).savePassengerDetails(eq("whatsapp:91999"), captor.capture());

        List<?> saved = captor.getValue();
        assertThat(saved).hasSize(2);
        // The quoted "1" and the bare 2 must both arrive as real positions.
        assertThat(saved.get(0).toString()).contains("position=1");
        assertThat(saved.get(1).toString()).contains("position=2");
    }

    @Test
    void quotedPassengerCountBinds() {
        PassengerDetailsTool tool = new PassengerDetailsTool(bookingSessionService, properties);
        when(bookingSessionService.setPassengerCount(anyString(), eq(5)))
                .thenReturn(new BookingStateView("SUCCESS", null, null, null, 101,
                        "IndiGo Delhi->Goa", 5, 0, List.of()));

        widenedCallback("setPassengerCount", tool).call("{\"passengerCount\":\"5\"}", context());

        verify(bookingSessionService).setPassengerCount("whatsapp:91999", 5);
    }

    private ToolContext context() {
        return new ToolContext(Map.of(ToolConversation.CONVERSATION_ID, "whatsapp:91999"));
    }
}
