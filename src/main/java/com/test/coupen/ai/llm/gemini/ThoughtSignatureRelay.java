package com.test.coupen.ai.llm.gemini;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Carries Gemini's {@code thought_signature} across the legs of a tool-calling exchange.
 *
 * <h2>Why this exists</h2>
 * <p>Gemini 3 attaches an opaque signature to every function call it emits and rejects the
 * follow-up request if that signature is not sent back:</p>
 *
 * <pre>
 * HTTP 400 INVALID_ARGUMENT — Function call is missing a thought_signature in functionCall parts.
 * </pre>
 *
 * <p>Spring AI 1.0.3's {@code OpenAiApi.ChatCompletionMessage.ToolCall} is a record with only
 * {@code index}, {@code id}, {@code type} and {@code function}. The signature is therefore
 * discarded by Jackson the moment the response is deserialised, and there is no field to put it
 * back into. Every tool call fails on its second leg, so the agent can never answer.</p>
 *
 * <h2>Why at this level</h2>
 * <p>Fixing it in the DTOs would mean forking {@code OpenAiApi} — a core Spring AI type — and
 * re-forking it on every upgrade. Operating on the raw JSON instead means Spring AI's model layer
 * is untouched: the signature is lifted off the response after Spring AI has read what it needs,
 * and grafted back onto the outgoing request before it leaves. Neither side knows.</p>
 *
 * <h2>Why it captures every unknown field, not "thought_signature"</h2>
 * <p>The exact placement in the OpenAI-compatibility shape is not contractual — it has appeared
 * both directly on the tool call and nested under {@code extra_content}. Rather than guess, this
 * records <em>every</em> property that is not part of the OpenAI tool-call schema and replays it
 * verbatim. That is correct whatever the field is called, and it degrades to a no-op against
 * providers that send nothing extra.</p>
 *
 * <h2>Scope of the state</h2>
 * <p>Signatures are held per thread. Spring AI's non-streaming tool loop runs every leg of an
 * exchange on one thread, and intermediate tool-call messages never reach chat memory, so
 * nothing needs to outlive the call. Thread-confinement also means one customer's signatures can
 * never be attached to another's request. The map is bounded so a pooled worker thread cannot
 * accumulate entries indefinitely.</p>
 */
public class ThoughtSignatureRelay {

    private static final Logger log = LoggerFactory.getLogger(ThoughtSignatureRelay.class);

    /** Fields defined by the OpenAI tool-call schema. Anything else is provider-specific. */
    private static final Set<String> KNOWN_TOOL_CALL_FIELDS = Set.of("id", "type", "index", "function");

    /** Cap per worker thread. A single exchange uses a handful of entries. */
    private static final int MAX_ENTRIES_PER_THREAD = 64;

    private final ObjectMapper objectMapper;

    private final ThreadLocal<Map<String, Captured>> store =
            ThreadLocal.withInitial(() -> new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Captured> eldest) {
                    return size() > MAX_ENTRIES_PER_THREAD;
                }
            });

    public ThoughtSignatureRelay(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /** Provider-specific fields seen alongside one tool call. */
    private record Captured(ObjectNode toolCallExtras, ObjectNode messageExtras) {
    }

    // ── Response side ─────────────────────────────────────────────────────────────────

    /**
     * Records provider-specific fields from a chat-completion response.
     *
     * <p>Never throws: a body this cannot read simply yields nothing to replay, which is the
     * behaviour the application had before the relay existed.</p>
     */
    public void capture(byte[] responseBody) {
        if (responseBody == null || responseBody.length == 0) {
            return;
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode choices = root.path("choices");
            if (!choices.isArray()) {
                return;
            }
            int captured = 0;
            for (JsonNode choice : choices) {
                captured += captureFromMessage(choice.path("message"));
            }
            if (captured > 0) {
                log.debug("Captured provider tool-call metadata for {} call(s)", captured);
            }
        } catch (Exception ex) {
            log.debug("Could not inspect response for tool-call metadata — continuing without it", ex);
        }
    }

    private int captureFromMessage(JsonNode message) {
        JsonNode toolCalls = message.path("tool_calls");
        if (!toolCalls.isArray() || toolCalls.isEmpty()) {
            return 0;
        }
        // Some shapes place the signature on the message rather than the individual call.
        ObjectNode messageExtras = extrasOf(message, Set.of("role", "content", "tool_calls",
                "refusal", "annotations", "audio", "function_call", "reasoning_content"));

        int count = 0;
        boolean firstCall = true;
        for (JsonNode toolCall : toolCalls) {
            String id = toolCall.path("id").asText(null);
            if (id == null || id.isBlank()) {
                continue;
            }
            ObjectNode toolCallExtras = extrasOf(toolCall, KNOWN_TOOL_CALL_FIELDS);
            if (toolCallExtras.isEmpty() && (messageExtras.isEmpty() || !firstCall)) {
                continue;
            }
            store.get().put(id, new Captured(
                    toolCallExtras,
                    firstCall ? messageExtras : objectMapper.createObjectNode()));
            firstCall = false;
            count++;
        }
        return count;
    }

    private ObjectNode extrasOf(JsonNode node, Set<String> knownFields) {
        ObjectNode extras = objectMapper.createObjectNode();
        if (!node.isObject()) {
            return extras;
        }
        for (Map.Entry<String, JsonNode> field : node.properties()) {
            if (!knownFields.contains(field.getKey())) {
                extras.set(field.getKey(), field.getValue().deepCopy());
            }
        }
        return extras;
    }

    // ── Request side ──────────────────────────────────────────────────────────────────

    /**
     * Grafts previously captured fields back onto the assistant tool calls in an outgoing
     * request, matching on tool-call id.
     *
     * @return the rewritten body, or the original array when there is nothing to add
     */
    public byte[] apply(byte[] requestBody) {
        if (requestBody == null || requestBody.length == 0 || store.get().isEmpty()) {
            return requestBody;
        }
        try {
            JsonNode root = objectMapper.readTree(requestBody);
            JsonNode messages = root.path("messages");
            if (!messages.isArray()) {
                return requestBody;
            }

            List<String> restored = new ArrayList<>();
            for (JsonNode message : messages) {
                restoreInto(message, restored);
            }
            if (restored.isEmpty()) {
                return requestBody;
            }

            log.debug("Replayed provider tool-call metadata for {}", restored);
            return objectMapper.writeValueAsBytes(root);

        } catch (Exception ex) {
            // A request we cannot rewrite is still a valid request — let it go out untouched
            // and fail on its own merits rather than being mangled here.
            log.warn("Could not replay tool-call metadata onto the request — sending as-is", ex);
            return requestBody;
        }
    }

    private void restoreInto(JsonNode message, List<String> restored) {
        if (!(message instanceof ObjectNode messageNode)) {
            return;
        }
        JsonNode toolCalls = messageNode.path("tool_calls");
        if (!toolCalls.isArray()) {
            return;
        }
        for (JsonNode toolCall : toolCalls) {
            if (!(toolCall instanceof ObjectNode toolCallNode)) {
                continue;
            }
            String id = toolCallNode.path("id").asText(null);
            Captured captured = id == null ? null : store.get().get(id);
            if (captured == null) {
                continue;
            }
            captured.toolCallExtras().properties()
                    .forEach(field -> toolCallNode.set(field.getKey(), field.getValue().deepCopy()));
            captured.messageExtras().properties()
                    .forEach(field -> messageNode.set(field.getKey(), field.getValue().deepCopy()));
            restored.add(id);
        }
    }

    /** Visible for tests and for the interceptor's diagnostics. */
    public int trackedSignatureCount() {
        return store.get().size();
    }

    /** Drops this thread's state. */
    public void clear() {
        store.remove();
    }
}
