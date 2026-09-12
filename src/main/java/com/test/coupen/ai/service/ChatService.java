package com.test.coupen.ai.service;

import com.test.coupen.ai.model.AgentReply;
import com.test.coupen.ai.model.ChatMessage;

/**
 * Entry point into the AI agent for any channel.
 *
 * <p>Implementations must never throw for a business or infrastructure failure — a channel
 * always needs something to send back to the customer. Failures surface as an
 * {@link AgentReply} with {@code degraded == true}.</p>
 */
public interface ChatService {

    AgentReply reply(ChatMessage message);

    /** Drops the stored history for a conversation, e.g. on a "reset"/"start over" command. */
    void resetConversation(String conversationId);
}
