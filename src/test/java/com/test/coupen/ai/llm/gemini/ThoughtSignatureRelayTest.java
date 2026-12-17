package com.test.coupen.ai.llm.gemini;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Covers the round trip that Gemini 3 requires and Spring AI's DTOs cannot perform.
 *
 * <p>Both placements seen from the OpenAI-compatibility layer are exercised — the signature
 * nested under {@code extra_content} on the tool call, and carried directly on it — because the
 * relay is deliberately written not to depend on which one arrives.</p>
 */
class ThoughtSignatureRelayTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final ThoughtSignatureRelay relay = new ThoughtSignatureRelay(objectMapper);

    @AfterEach
    void tearDown() {
        relay.clear();
    }

    private byte[] bytes(String json) {
        return json.getBytes(StandardCharsets.UTF_8);
    }

    private JsonNode parse(byte[] json) throws Exception {
        return objectMapper.readTree(json);
    }

    /** A response carrying the signature nested under extra_content, as Gemini sends it. */
    private static final String RESPONSE_WITH_EXTRA_CONTENT = """
            {"id":"chatcmpl-1","choices":[{"index":0,"finish_reason":"tool_calls","message":{
              "role":"assistant","content":null,"tool_calls":[
                {"id":"call_abc","type":"function",
                 "function":{"name":"getBookingState","arguments":"{}"},
                 "extra_content":{"google":{"thought_signature":"CvsBAdHtim8opaque=="}}}]}}]}
            """;

    /** The follow-up Spring AI builds — same tool call, signature already lost. */
    private static final String FOLLOW_UP_REQUEST = """
            {"model":"gemini-3.5-flash","messages":[
              {"role":"user","content":"101"},
              {"role":"assistant","tool_calls":[
                {"id":"call_abc","type":"function",
                 "function":{"name":"getBookingState","arguments":"{}"}}]},
              {"role":"tool","tool_call_id":"call_abc","content":"{\\"stage\\":\\"NEW\\"}"}]}
            """;

    // ── The reported failure ──────────────────────────────────────────────────────────

    @Test
    void theSignatureSurvivesFromResponseToFollowUpRequest() throws Exception {
        relay.capture(bytes(RESPONSE_WITH_EXTRA_CONTENT));
        byte[] rewritten = relay.apply(bytes(FOLLOW_UP_REQUEST));

        JsonNode toolCall = parse(rewritten).path("messages").get(1).path("tool_calls").get(0);

        assertThat(toolCall.path("extra_content").path("google").path("thought_signature").asText())
                .isEqualTo("CvsBAdHtim8opaque==");
        // The OpenAI-standard fields must be left exactly as Spring AI wrote them.
        assertThat(toolCall.path("id").asText()).isEqualTo("call_abc");
        assertThat(toolCall.path("function").path("name").asText()).isEqualTo("getBookingState");
    }

    @Test
    void aSignatureCarriedDirectlyOnTheToolCallAlsoSurvives() throws Exception {
        relay.capture(bytes("""
                {"choices":[{"message":{"role":"assistant","tool_calls":[
                  {"id":"call_xyz","type":"function",
                   "function":{"name":"searchFlights","arguments":"{}"},
                   "thought_signature":"direct-form-sig"}]}}]}
                """));

        byte[] rewritten = relay.apply(bytes("""
                {"messages":[{"role":"assistant","tool_calls":[
                  {"id":"call_xyz","type":"function",
                   "function":{"name":"searchFlights","arguments":"{}"}}]}]}
                """));

        assertThat(parse(rewritten).path("messages").get(0).path("tool_calls").get(0)
                .path("thought_signature").asText()).isEqualTo("direct-form-sig");
    }

    @Test
    void aMessageLevelSignatureIsRestoredOntoTheMessage() throws Exception {
        relay.capture(bytes("""
                {"choices":[{"message":{"role":"assistant","content":null,
                  "extra_content":{"google":{"thought_signature":"message-level-sig"}},
                  "tool_calls":[{"id":"call_m","type":"function",
                    "function":{"name":"getBookingState","arguments":"{}"}}]}}]}
                """));

        byte[] rewritten = relay.apply(bytes("""
                {"messages":[{"role":"assistant","tool_calls":[
                  {"id":"call_m","type":"function",
                   "function":{"name":"getBookingState","arguments":"{}"}}]}]}
                """));

        assertThat(parse(rewritten).path("messages").get(0)
                .path("extra_content").path("google").path("thought_signature").asText())
                .isEqualTo("message-level-sig");
    }

    @Test
    void parallelToolCallsAreMatchedByIdNotByPosition() throws Exception {
        relay.capture(bytes("""
                {"choices":[{"message":{"role":"assistant","tool_calls":[
                  {"id":"call_1","type":"function","function":{"name":"a","arguments":"{}"},
                   "extra_content":{"sig":"one"}},
                  {"id":"call_2","type":"function","function":{"name":"b","arguments":"{}"},
                   "extra_content":{"sig":"two"}}]}}]}
                """));

        // Deliberately reversed on the way out.
        byte[] rewritten = relay.apply(bytes("""
                {"messages":[{"role":"assistant","tool_calls":[
                  {"id":"call_2","type":"function","function":{"name":"b","arguments":"{}"}},
                  {"id":"call_1","type":"function","function":{"name":"a","arguments":"{}"}}]}]}
                """));

        JsonNode toolCalls = parse(rewritten).path("messages").get(0).path("tool_calls");
        assertThat(toolCalls.get(0).path("extra_content").path("sig").asText()).isEqualTo("two");
        assertThat(toolCalls.get(1).path("extra_content").path("sig").asText()).isEqualTo("one");
    }

    // ── Must not disturb anything else ────────────────────────────────────────────────

    @Test
    void aRequestIsReturnedUntouchedWhenNothingWasCaptured() {
        byte[] original = bytes(FOLLOW_UP_REQUEST);

        // Same array instance back: the interceptor uses identity to skip the Content-Length fix.
        assertThat(relay.apply(original)).isSameAs(original);
    }

    @Test
    void aResponseWithoutProviderExtrasCapturesNothing() {
        relay.capture(bytes("""
                {"choices":[{"message":{"role":"assistant","tool_calls":[
                  {"id":"call_plain","type":"function",
                   "function":{"name":"searchFlights","arguments":"{}"}}]}}]}
                """));

        assertThat(relay.trackedSignatureCount()).isZero();
    }

    @Test
    void anOrdinaryTextResponseIsIgnored() {
        relay.capture(bytes("""
                {"choices":[{"message":{"role":"assistant","content":"Cheapest is SpiceJet"}}]}
                """));

        assertThat(relay.trackedSignatureCount()).isZero();
    }

    @Test
    void unrelatedToolCallsAreLeftAloneWhenNoSignatureMatches() throws Exception {
        relay.capture(bytes(RESPONSE_WITH_EXTRA_CONTENT));

        byte[] rewritten = relay.apply(bytes("""
                {"messages":[{"role":"assistant","tool_calls":[
                  {"id":"call_unknown","type":"function",
                   "function":{"name":"searchFlights","arguments":"{}"}}]}]}
                """));

        assertThat(parse(rewritten).path("messages").get(0).path("tool_calls").get(0)
                .has("extra_content")).isFalse();
    }

    @Test
    void malformedPayloadsNeverThrow() {
        byte[] garbage = bytes("<html>502 Bad Gateway</html>");

        relay.capture(garbage);
        assertThat(relay.apply(garbage)).isSameAs(garbage);

        relay.capture(null);
        relay.capture(new byte[0]);
        assertThat(relay.apply(null)).isNull();
    }

    @Test
    void aRequestThatCannotBeParsedIsSentAsIs() {
        relay.capture(bytes(RESPONSE_WITH_EXTRA_CONTENT));
        byte[] garbage = bytes("not json at all");

        assertThat(relay.apply(garbage)).isSameAs(garbage);
    }

    @Test
    void stateIsBoundedSoAPooledWorkerThreadCannotGrowForever() {
        for (int i = 0; i < 500; i++) {
            relay.capture(bytes("""
                    {"choices":[{"message":{"role":"assistant","tool_calls":[
                      {"id":"call_%d","type":"function","function":{"name":"a","arguments":"{}"},
                       "extra_content":{"sig":"s%d"}}]}}]}
                    """.formatted(i, i)));
        }

        assertThat(relay.trackedSignatureCount()).isLessThanOrEqualTo(64);
    }

    @Test
    void stateIsConfinedToTheCallingThread() throws Exception {
        relay.capture(bytes(RESPONSE_WITH_EXTRA_CONTENT));
        assertThat(relay.trackedSignatureCount()).isEqualTo(1);

        // One customer's signatures must never be attached to another customer's request.
        Thread other = new Thread(() -> {
            assertThat(relay.trackedSignatureCount()).isZero();
            byte[] request = bytes(FOLLOW_UP_REQUEST);
            assertThat(relay.apply(request)).isSameAs(request);
        });
        other.start();
        other.join();
    }
}
