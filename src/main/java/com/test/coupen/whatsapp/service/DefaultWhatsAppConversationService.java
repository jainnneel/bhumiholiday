package com.test.coupen.whatsapp.service;

import com.test.coupen.ai.model.AgentReply;
import com.test.coupen.ai.model.ChatMessage;
import com.test.coupen.ai.service.ChatService;
import com.test.coupen.dto.WhatsAppWebhookRequest;
import com.test.coupen.whatsapp.client.WhatsAppMessageSender;
import com.test.coupen.whatsapp.config.WhatsAppAsyncConfig;
import com.test.coupen.whatsapp.mapper.WhatsAppMessageMapper;
import com.test.coupen.whatsapp.support.InboundMessageDeduplicator;
import com.test.coupen.whatsapp.support.PhoneNumbers;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Glue between the WhatsApp channel and the channel-agnostic {@link ChatService}.
 *
 * <p>Owns the concerns that belong to the transport — idempotency, unsupported media types,
 * conversation resets, delivery — and none of the concerns that belong to the agent.</p>
 */
@Service
public class DefaultWhatsAppConversationService implements WhatsAppConversationService {

    private static final Logger log = LoggerFactory.getLogger(DefaultWhatsAppConversationService.class);

    /** Explicit escape hatch so a customer can drop a confused conversation and start over. */
    private static final Set<String> RESET_COMMANDS = Set.of("reset", "restart", "start over", "clear", "/reset");

    private static final String RESET_ACK =
            "Done, I've cleared our previous chat. Where would you like to fly?";

    private static final String UNSUPPORTED_MEDIA =
            "I can only read text messages right now. Please type your travel request, "
                    + "for example: Delhi to Goa on 5 August for 2 adults.";

    private final ChatService chatService;
    private final WhatsAppMessageMapper mapper;
    private final WhatsAppMessageSender sender;
    private final InboundMessageDeduplicator deduplicator;

    public DefaultWhatsAppConversationService(ChatService chatService,
                                              WhatsAppMessageMapper mapper,
                                              WhatsAppMessageSender sender,
                                              InboundMessageDeduplicator deduplicator) {
        this.chatService = chatService;
        this.mapper = mapper;
        this.sender = sender;
        this.deduplicator = deduplicator;
    }

    @Override
    @Async(WhatsAppAsyncConfig.EXECUTOR)
    public void handleAsync(WhatsAppWebhookRequest request) {
        try {
            List<ChatMessage> messages = mapper.toChatMessages(request);

            if (messages.isEmpty()) {
                // Either a status callback (delivered/read) or a media message.
                handleUnsupported(request);
                return;
            }
            messages.forEach(this::process);

        } catch (Exception ex) {
            // Nothing may escape an @Async void method — it would only reach the executor's
            // default handler and be lost.
            log.error("Unhandled failure while processing a WhatsApp webhook payload", ex);
        }
    }

    /**
     * Turns for one conversation are serialised.
     *
     * <p>A customer often fires two messages in quick succession ("101" then "2 passengers").
     * Handled concurrently, both turns would read the same booking state and the second write
     * would silently discard the first — a passenger, or an entire flight selection, vanishing.
     * Locks are interned per conversation and dropped once no turn holds them, so the map cannot
     * grow with the customer base.</p>
     */
    private final ConcurrentMap<String, ReentrantLock> conversationLocks = new ConcurrentHashMap<>();

    private void process(ChatMessage message) {
        String conversationId = message.conversationId();
        ReentrantLock lock = conversationLocks.computeIfAbsent(conversationId, k -> new ReentrantLock());
        lock.lock();
        try {
            processLocked(message);
        } finally {
            lock.unlock();
            // Only discard when nobody else is queued behind us, otherwise a waiting turn would
            // take a different lock object and the mutual exclusion would be lost.
            conversationLocks.computeIfPresent(conversationId,
                    (k, existing) -> existing.hasQueuedThreads() || existing.isLocked() ? existing : null);
        }
    }

    private void processLocked(ChatMessage message) {
        MDC.put("conversationId", message.conversationId());
        MDC.put("waMessageId", String.valueOf(message.externalId()));
        try {
            if (!deduplicator.markIfFirstSeen(message.externalId())) {
                return;
            }

            log.info("Inbound WhatsApp message | from={} messageId={} chars={}",
                    PhoneNumbers.mask(message.senderId()), message.externalId(),
                    message.text() == null ? 0 : message.text().length());

            if (isResetCommand(message.text())) {
                chatService.resetConversation(message.conversationId());
                sender.sendText(message.senderId(), RESET_ACK);
                return;
            }

            AgentReply reply = chatService.reply(message);

            boolean delivered = sender.sendText(message.senderId(), reply.text());
            if (!delivered) {
                log.error("Agent produced a reply but delivery failed | to={} messageId={}",
                        PhoneNumbers.mask(message.senderId()), message.externalId());
            }
            if (reply.degraded()) {
                log.warn("Degraded reply served | to={} messageId={}",
                        PhoneNumbers.mask(message.senderId()), message.externalId());
            }

        } catch (Exception ex) {
            log.error("Failed to process message | from={} messageId={}",
                    PhoneNumbers.mask(message.senderId()), message.externalId(), ex);
        } finally {
            MDC.remove("conversationId");
            MDC.remove("waMessageId");
        }
    }

    /**
     * Media and other non-text messages get an explicit nudge. Silence reads as a broken bot,
     * and the LLM is never invoked for content it cannot see.
     */
    private void handleUnsupported(WhatsAppWebhookRequest request) {
        List<String> senders = mapper.unsupportedMessageSenders(request);
        if (senders.isEmpty()) {
            log.debug("Webhook payload carried no inbound messages (status callback) — ignoring.");
            return;
        }
        senders.stream().distinct().forEach(phone -> {
            log.info("Unsupported message type received | from={}", PhoneNumbers.mask(phone));
            sender.sendText(phone, UNSUPPORTED_MEDIA);
        });
    }

    private boolean isResetCommand(String text) {
        return text != null && RESET_COMMANDS.contains(text.trim().toLowerCase(Locale.ROOT));
    }
}
