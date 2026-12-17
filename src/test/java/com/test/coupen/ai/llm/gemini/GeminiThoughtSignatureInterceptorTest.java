package com.test.coupen.ai.llm.gemini;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.util.StreamUtils;
import org.springframework.web.client.RestClient;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Exercises the interceptor over a real socket.
 *
 * <p>Rewriting a request body changes its length while {@code Content-Length} has already been
 * set from the original bytes. A stale header truncates the payload at the server, producing
 * invalid JSON — a failure that a mocked transport would not reproduce, so a real HTTP server is
 * used here.</p>
 */
class GeminiThoughtSignatureInterceptorTest {

    private HttpServer server;
    private final List<String> receivedBodies = new ArrayList<>();
    private volatile String cannedResponse = "{}";
    private RestClient restClient;

    private static final String RESPONSE_WITH_SIGNATURE = """
            {"id":"chatcmpl-1","choices":[{"index":0,"finish_reason":"tool_calls","message":{
              "role":"assistant","content":null,"tool_calls":[
                {"id":"call_abc","type":"function",
                 "function":{"name":"getBookingState","arguments":"{}"},
                 "extra_content":{"google":{"thought_signature":"CvsBAdHtim8opaque=="}}}]}}],
             "usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}
            """;

    private static final String FOLLOW_UP_REQUEST = """
            {"model":"gemini-3.5-flash","messages":[
              {"role":"user","content":"101"},
              {"role":"assistant","tool_calls":[
                {"id":"call_abc","type":"function",
                 "function":{"name":"getBookingState","arguments":"{}"}}]},
              {"role":"tool","tool_call_id":"call_abc","content":"{}"}]}
            """;

    @BeforeEach
    void startServer() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1beta/openai/chat/completions", exchange -> {
            // Reads exactly Content-Length bytes: a stale header shows up as truncated JSON.
            byte[] body = StreamUtils.copyToByteArray(exchange.getRequestBody());
            receivedBodies.add(new String(body, StandardCharsets.UTF_8));

            byte[] payload = cannedResponse.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, payload.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(payload);
            }
        });
        server.start();

        // targetHost is injectable precisely so the relay can be scoped — here, to the test server.
        ThoughtSignatureRelay relay = new ThoughtSignatureRelay(new ObjectMapper());
        restClient = RestClient.builder()
                .baseUrl("http://127.0.0.1:" + server.getAddress().getPort())
                .requestInterceptor(new GeminiThoughtSignatureInterceptor(relay, "127.0.0.1"))
                .build();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private String post(String body) {
        return restClient.post()
                .uri("/v1beta/openai/chat/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);
    }

    @Test
    void theSignatureIsCapturedThenReplayedOnTheNextRequest() throws Exception {
        cannedResponse = RESPONSE_WITH_SIGNATURE;

        // Leg 1: the model returns a tool call carrying a signature.
        post("""
                {"model":"gemini-3.5-flash","messages":[{"role":"user","content":"101"}]}""");

        // Leg 2: Spring AI sends the tool result back, signature already stripped by its DTOs.
        post(FOLLOW_UP_REQUEST);

        assertThat(receivedBodies).hasSize(2);
        String secondLeg = receivedBodies.get(1);

        // Complete and parseable — proves Content-Length was corrected after the rewrite.
        var parsed = new ObjectMapper().readTree(secondLeg);
        assertThat(parsed.path("messages")).hasSize(3);
        assertThat(parsed.path("messages").get(1).path("tool_calls").get(0)
                .path("extra_content").path("google").path("thought_signature").asText())
                .isEqualTo("CvsBAdHtim8opaque==");
    }

    @Test
    void theResponseBodyIsStillReadableAfterBeingBufferedForCapture() {
        cannedResponse = RESPONSE_WITH_SIGNATURE;

        String received = post("""
                {"model":"gemini-3.5-flash","messages":[{"role":"user","content":"hi"}]}""");

        // Spring AI must see the untouched response; buffering is invisible to it.
        assertThat(received).isEqualTo(RESPONSE_WITH_SIGNATURE);
    }

    @Test
    void requestsAreUntouchedWhenTheProviderSendsNoSignature() {
        cannedResponse = """
                {"choices":[{"message":{"role":"assistant","content":"Cheapest is SpiceJet"}}]}""";

        post("""
                {"model":"gemini-3.5-flash","messages":[{"role":"user","content":"hi"}]}""");
        post(FOLLOW_UP_REQUEST);

        assertThat(receivedBodies.get(1)).isEqualToIgnoringWhitespace(FOLLOW_UP_REQUEST);
    }

    @Test
    void trafficToOtherHostsIsNotIntercepted() {
        cannedResponse = RESPONSE_WITH_SIGNATURE;

        // Scoped to a host this client never reaches, so the interceptor must stay inert.
        RestClient other = RestClient.builder()
                .baseUrl("http://127.0.0.1:" + server.getAddress().getPort())
                .requestInterceptor(new GeminiThoughtSignatureInterceptor(
                        new ThoughtSignatureRelay(new ObjectMapper()),
                        "generativelanguage.googleapis.com"))
                .build();

        other.post().uri("/v1beta/openai/chat/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .body(RESPONSE_WITH_SIGNATURE).retrieve().body(String.class);
        other.post().uri("/v1beta/openai/chat/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .body(FOLLOW_UP_REQUEST).retrieve().body(String.class);

        assertThat(receivedBodies.get(1)).isEqualToIgnoringWhitespace(FOLLOW_UP_REQUEST);
    }
}
