package com.test.coupen.ai.service;

/**
 * Anything holding state keyed by conversation id that must be dropped when a customer resets
 * the conversation.
 *
 * <p>{@link ChatService#resetConversation} clears every implementation it finds. A future store —
 * seat holds, meal preferences, a payment intent — becomes reset-aware simply by implementing
 * this; nothing in the chat service or the channel changes.</p>
 */
public interface ConversationScopedStore {

    void clear(String conversationId);
}
