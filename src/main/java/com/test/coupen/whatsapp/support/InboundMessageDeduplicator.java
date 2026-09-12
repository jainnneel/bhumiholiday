package com.test.coupen.whatsapp.support;

import com.test.coupen.whatsapp.config.WhatsAppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Suppresses duplicate deliveries of the same inbound message.
 *
 * <p>Meta redelivers a webhook whenever it does not receive a timely 2xx, so the same
 * {@code message.id} can arrive several times. Without a guard the customer receives the same
 * answer two or three times and every duplicate costs an LLM call.</p>
 *
 * <p><strong>Limitation:</strong> this is a per-JVM cache. Behind more than one instance a
 * duplicate that lands on a different pod is not caught. If the deployment scales out, back
 * this with a shared store — a Redis {@code SET NX} on the message id with a short TTL, or a
 * unique-constrained {@code processed_message} table — behind the same interface.</p>
 */
@Component
public class InboundMessageDeduplicator {

    private static final Logger log = LoggerFactory.getLogger(InboundMessageDeduplicator.class);

    private final Map<String, Boolean> seen;

    public InboundMessageDeduplicator(WhatsAppProperties properties) {
        int capacity = properties.getDedupeCacheSize();
        this.seen = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, false) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Boolean> eldest) {
                return size() > capacity;
            }
        });
    }

    /**
     * @return true when this id has not been seen before and processing should continue
     */
    public boolean markIfFirstSeen(String messageId) {
        if (!StringUtils.hasText(messageId)) {
            // No id to key on — process it rather than silently dropping a real customer message.
            return true;
        }
        boolean first = seen.putIfAbsent(messageId, Boolean.TRUE) == null;
        if (!first) {
            log.info("Duplicate WhatsApp delivery ignored | messageId={}", messageId);
        }
        return first;
    }
}
