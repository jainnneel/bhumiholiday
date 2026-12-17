package com.test.coupen.ai.tool;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.definition.DefaultToolDefinition;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.ai.tool.metadata.ToolMetadata;

/**
 * Decorates a {@link ToolCallback} so the schema advertised to the model tolerates quoted
 * numbers, while execution is left completely untouched.
 *
 * <p>A decorator rather than a rebuilt callback: the underlying {@code MethodToolCallback} keeps
 * ownership of argument binding, {@link ToolContext} injection and result conversion, so this
 * cannot drift from Spring AI's behaviour when the version moves. See
 * {@link LenientNumericSchema} for why the widening is necessary at all.</p>
 */
public class SchemaWideningToolCallback implements ToolCallback {

    private final ToolCallback delegate;
    private final ToolDefinition wideneDefinition;

    public SchemaWideningToolCallback(ToolCallback delegate, ObjectMapper objectMapper) {
        this.delegate = delegate;
        ToolDefinition original = delegate.getToolDefinition();
        this.wideneDefinition = DefaultToolDefinition.builder()
                .name(original.name())
                .description(original.description())
                .inputSchema(LenientNumericSchema.widen(original.inputSchema(), objectMapper))
                .build();
    }

    @Override
    public ToolDefinition getToolDefinition() {
        return wideneDefinition;
    }

    @Override
    public ToolMetadata getToolMetadata() {
        return delegate.getToolMetadata();
    }

    @Override
    public String call(String toolInput) {
        return delegate.call(toolInput);
    }

    @Override
    public String call(String toolInput, ToolContext toolContext) {
        return delegate.call(toolInput, toolContext);
    }
}
