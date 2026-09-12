package com.test.coupen.whatsapp.client;

/**
 * Outbound side of the WhatsApp channel.
 */
public interface WhatsAppMessageSender {

    /**
     * Sends a free-form text message.
     *
     * <p>Implementations split oversized bodies to respect WhatsApp's 4096-character limit and
     * must not throw — a delivery failure is logged, not propagated into the agent flow.</p>
     *
     * @param recipientPhone recipient in international format without a leading plus
     * @param text           message body
     * @return true when every part was accepted by the Cloud API
     */
    boolean sendText(String recipientPhone, String text);
}
