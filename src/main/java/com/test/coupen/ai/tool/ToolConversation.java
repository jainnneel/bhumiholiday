package com.test.coupen.ai.tool;

import org.springframework.ai.chat.model.ToolContext;

/**
 * Reads the conversation id a tool is executing for.
 *
 * <p>The id travels through Spring AI's {@link ToolContext}, never as a tool parameter. That is
 * a deliberate security boundary: a tool argument is chosen by the model, and the model is
 * influenced by customer text, so a {@code conversationId} parameter would be an instruction
 * away from reading another customer's booking. {@code ToolContext} is set by the chat service
 * from the authenticated channel identity and is not part of the schema the model sees.</p>
 */
public final class ToolConversation {

    /** Key under which the chat service publishes the conversation id. */
    public static final String CONVERSATION_ID = "conversationId";

    private ToolConversation() {
    }

    /**
     * @throws IllegalStateException when the id is absent, which can only mean a tool was invoked
     *                               outside a conversation — never something to guess a value for
     */
    public static String conversationId(ToolContext toolContext) {
        Object value = toolContext == null || toolContext.getContext() == null
                ? null
                : toolContext.getContext().get(CONVERSATION_ID);

        if (value instanceof String id && !id.isBlank()) {
            return id;
        }
        throw new IllegalStateException(
                "No conversationId in ToolContext — the tool was invoked outside a conversation.");
    }
}
