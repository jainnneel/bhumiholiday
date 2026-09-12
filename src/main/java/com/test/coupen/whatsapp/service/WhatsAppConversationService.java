package com.test.coupen.whatsapp.service;

import com.test.coupen.dto.WhatsAppWebhookRequest;

/**
 * Channel-side orchestration for inbound WhatsApp traffic.
 */
public interface WhatsAppConversationService {

    /**
     * Processes a webhook payload asynchronously: maps it, de-duplicates it, runs the agent and
     * sends the reply. Returns immediately so the controller can acknowledge Meta inside its
     * retry window.
     */
    void handleAsync(WhatsAppWebhookRequest request);
}
