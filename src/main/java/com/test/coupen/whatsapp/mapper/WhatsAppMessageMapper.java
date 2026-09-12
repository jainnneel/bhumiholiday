package com.test.coupen.whatsapp.mapper;

import com.test.coupen.ai.model.ChatMessage;
import com.test.coupen.dto.WhatsAppWebhookRequest;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Flattens Meta's deeply nested webhook envelope into {@link ChatMessage}.
 *
 * <p>This is the only class in the application allowed to know that shape. Everything past it
 * deals in a channel-neutral model, which is what keeps the agent reusable across channels.</p>
 */
@Component
public class WhatsAppMessageMapper {

    public static final String CHANNEL = "WHATSAPP";
    private static final String TEXT_TYPE = "text";

    /**
     * A single webhook POST can carry several entries, changes and messages, and status-only
     * callbacks (delivered/read receipts) carry no messages at all. Everything non-text is
     * dropped here — the caller answers those separately.
     */
    public List<ChatMessage> toChatMessages(WhatsAppWebhookRequest request) {
        List<ChatMessage> messages = new ArrayList<>();
        if (request == null || request.entry() == null) {
            return messages;
        }

        Instant receivedAt = Instant.now();

        for (WhatsAppWebhookRequest.Entry entry : request.entry()) {
            if (entry == null || entry.changes() == null) {
                continue;
            }
            for (WhatsAppWebhookRequest.Change change : entry.changes()) {
                if (change == null || change.value() == null || change.value().messages() == null) {
                    continue;
                }
                Map<String, String> namesByWaId = contactNames(change.value());

                for (WhatsAppWebhookRequest.Message message : change.value().messages()) {
                    toChatMessage(message, namesByWaId, receivedAt).ifPresent(messages::add);
                }
            }
        }
        return messages;
    }

    /**
     * Reports whether the payload contained at least one message of a type we cannot read
     * (image, audio, location, sticker…). Used to send a helpful "text only" nudge instead of
     * leaving the customer with silence.
     */
    public List<String> unsupportedMessageSenders(WhatsAppWebhookRequest request) {
        List<String> senders = new ArrayList<>();
        if (request == null || request.entry() == null) {
            return senders;
        }
        for (WhatsAppWebhookRequest.Entry entry : request.entry()) {
            if (entry == null || entry.changes() == null) {
                continue;
            }
            for (WhatsAppWebhookRequest.Change change : entry.changes()) {
                if (change == null || change.value() == null || change.value().messages() == null) {
                    continue;
                }
                for (WhatsAppWebhookRequest.Message message : change.value().messages()) {
                    if (message == null || !StringUtils.hasText(message.from())) {
                        continue;
                    }
                    boolean isText = TEXT_TYPE.equalsIgnoreCase(message.type())
                            && message.text() != null
                            && StringUtils.hasText(message.text().body());
                    if (!isText) {
                        senders.add(message.from());
                    }
                }
            }
        }
        return senders;
    }

    private Optional<ChatMessage> toChatMessage(WhatsAppWebhookRequest.Message message,
                                                Map<String, String> namesByWaId,
                                                Instant receivedAt) {
        if (message == null || !StringUtils.hasText(message.from())) {
            return Optional.empty();
        }
        if (!TEXT_TYPE.equalsIgnoreCase(message.type())
                || message.text() == null
                || !StringUtils.hasText(message.text().body())) {
            return Optional.empty();
        }

        String phone = message.from().trim();
        return Optional.of(new ChatMessage(
                conversationId(phone),
                CHANNEL,
                phone,
                namesByWaId.get(phone),
                message.text().body(),
                message.id(),
                receivedAt));
    }

    /**
     * One durable conversation per customer per channel. Prefixing with the channel keeps
     * WhatsApp history separate from any future channel that reuses the same phone number.
     */
    public static String conversationId(String phone) {
        return CHANNEL.toLowerCase() + ":" + phone;
    }

    private Map<String, String> contactNames(WhatsAppWebhookRequest.Value value) {
        if (value.contacts() == null) {
            return Map.of();
        }
        return value.contacts().stream()
                .filter(Objects::nonNull)
                .filter(c -> StringUtils.hasText(c.wa_id()))
                .filter(c -> c.profile() != null && StringUtils.hasText(c.profile().name()))
                .collect(Collectors.toMap(
                        WhatsAppWebhookRequest.Contact::wa_id,
                        c -> c.profile().name(),
                        (first, second) -> first));
    }
}
