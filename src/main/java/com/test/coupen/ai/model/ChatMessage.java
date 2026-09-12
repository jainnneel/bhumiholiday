package com.test.coupen.ai.model;

import java.time.Instant;

/**
 * Channel-agnostic inbound message.
 *
 * <p>The whole point of this record is that nothing below the controller layer knows what
 * WhatsApp is. Swapping in Telegram, web chat or IVR means writing a new mapper, not touching
 * the agent.</p>
 *
 * @param conversationId stable key for chat memory — one continuing conversation per customer
 * @param channel        originating channel, for logging and future per-channel behaviour
 * @param senderId       channel-native sender id (a phone number for WhatsApp)
 * @param senderName     display name if the channel supplies one, may be null
 * @param text           the customer's message text
 * @param externalId     channel-native message id, used for idempotency
 * @param receivedAt     server-side receive timestamp
 */
public record ChatMessage(
        String conversationId,
        String channel,
        String senderId,
        String senderName,
        String text,
        String externalId,
        Instant receivedAt
) {
}
