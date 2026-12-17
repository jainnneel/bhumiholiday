package com.test.coupen.ai.tool;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.config.TravelAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.support.ToolCallbacks;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Builds every {@link AiTool} bean into a {@link ToolCallback} once, at startup, and indexes it
 * by tool name.
 *
 * <p>Callbacks used to be handed to the {@code ChatClient} as defaults, which meant every request
 * carried every schema. They are now resolved per turn, so this owns construction — including the
 * Groq numeric-schema widening — and leaves selection to {@link ToolSelector}.</p>
 */
@Component
public class AgentToolCallbacks {

    private static final Logger log = LoggerFactory.getLogger(AgentToolCallbacks.class);

    private final Map<String, ToolCallback> byName = new LinkedHashMap<>();

    public AgentToolCallbacks(List<AiTool> tools,
                              ObjectMapper objectMapper,
                              TravelAgentProperties properties) {
        if (tools.isEmpty()) {
            log.warn("No AiTool beans registered — the agent will have no capabilities.");
        }
        boolean lenient = properties.getTools().isLenientNumericSchema();

        for (ToolCallback generated : ToolCallbacks.from(tools.toArray())) {
            ToolCallback callback = lenient
                    ? new SchemaWideningToolCallback(generated, objectMapper)
                    : generated;
            byName.put(callback.getToolDefinition().name(), callback);
        }

        log.info("Registered {} tool callback(s) {}: {}", byName.size(),
                lenient ? "with lenient numeric schemas" : "with strict schemas", byName.keySet());
    }

    /** All callbacks, in registration order. Used as the fail-open set. */
    public ToolCallback[] all() {
        return byName.values().toArray(ToolCallback[]::new);
    }

    public Optional<ToolCallback> byName(String name) {
        return Optional.ofNullable(byName.get(name));
    }

    /**
     * Resolves names to callbacks, skipping any that do not exist.
     *
     * <p>An unknown name means a tool was renamed without updating the selection rules. That is
     * a bug, but silently dropping the tool would strand the conversation, so it is logged and
     * the remaining tools are still offered.</p>
     */
    public ToolCallback[] resolve(List<String> names) {
        ToolCallback[] resolved = names.stream()
                .map(byName::get)
                .filter(java.util.Objects::nonNull)
                .toArray(ToolCallback[]::new);

        if (resolved.length != names.size()) {
            log.error("Tool selection referenced unknown tool(s). Requested={}, available={}",
                    names, byName.keySet());
        }
        return resolved;
    }

    /** Names of every registered tool, for diagnostics. */
    public List<String> names() {
        return List.copyOf(byName.keySet());
    }

    @Override
    public String toString() {
        return "AgentToolCallbacks" + Arrays.toString(byName.keySet().toArray());
    }
}
