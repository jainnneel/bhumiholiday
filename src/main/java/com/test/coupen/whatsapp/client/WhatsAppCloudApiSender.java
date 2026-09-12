package com.test.coupen.whatsapp.client;

import com.test.coupen.whatsapp.config.WhatsAppProperties;
import com.test.coupen.whatsapp.support.PhoneNumbers;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * WhatsApp Cloud API implementation of {@link WhatsAppMessageSender}.
 *
 * <p>Note the 24-hour customer service window: free-form text can only be delivered within
 * 24 hours of the customer's last inbound message. Outside it Meta rejects the send and an
 * approved message template is required — a limitation of the channel, not of this code.</p>
 */
@Component
public class WhatsAppCloudApiSender implements WhatsAppMessageSender {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppCloudApiSender.class);

    private final RestClient restClient;
    private final WhatsAppProperties properties;

    public WhatsAppCloudApiSender(WhatsAppProperties properties) {
        this.properties = properties;
        int timeoutMs = properties.getRequestTimeoutMs();
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(timeoutMs);
        requestFactory.setReadTimeout(timeoutMs);

        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .baseUrl(properties.getApiBaseUrl())
                .build();
    }

    @Override
    public boolean sendText(String recipientPhone, String text) {
        if (!StringUtils.hasText(recipientPhone) || !StringUtils.hasText(text)) {
            log.warn("Refusing to send an empty WhatsApp message | to={}",
                    PhoneNumbers.mask(recipientPhone));
            return false;
        }
        if (!StringUtils.hasText(properties.getAccessToken())
                || !StringUtils.hasText(properties.getPhoneNumberId())) {
            log.error("WhatsApp send skipped — whatsapp.access-token / whatsapp.phone-number-id "
                    + "are not configured.");
            return false;
        }

        List<String> parts = split(text, properties.getMaxOutboundChars());
        boolean allDelivered = true;

        for (int i = 0; i < parts.size(); i++) {
            boolean delivered = post(recipientPhone, parts.get(i));
            allDelivered &= delivered;
            if (!delivered) {
                // Stop on first failure: sending part 3 after part 2 was lost would read as
                // an incoherent conversation to the customer.
                log.error("Aborting multi-part WhatsApp send at part {}/{} | to={}",
                        i + 1, parts.size(), PhoneNumbers.mask(recipientPhone));
                break;
            }
        }
        return allDelivered;
    }

    private boolean post(String recipientPhone, String body) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messaging_product", "whatsapp");
        payload.put("recipient_type", "individual");
        payload.put("to", recipientPhone);
        payload.put("type", "text");
        payload.put("text", Map.of("preview_url", false, "body", body));

        String path = "/" + properties.getApiVersion() + "/" + properties.getPhoneNumberId() + "/messages";

        try {
            restClient.post()
                    .uri(path)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + properties.getAccessToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

            log.info("WhatsApp message sent | to={} chars={}",
                    PhoneNumbers.mask(recipientPhone), body.length());
            return true;
        } catch (Exception ex) {
            // Never log the payload: it can contain customer itinerary details, and never log
            // the access token, which lives in the header.
            log.error("WhatsApp send failed | to={} chars={} reason={}",
                    PhoneNumbers.mask(recipientPhone), body.length(), ex.getMessage(), ex);
            return false;
        }
    }

    /** Splits on line boundaries where possible so a message is not cut mid-sentence. */
    private List<String> split(String text, int limit) {
        List<String> parts = new ArrayList<>();
        if (text.length() <= limit) {
            parts.add(text);
            return parts;
        }
        int start = 0;
        while (start < text.length()) {
            int end = Math.min(start + limit, text.length());
            if (end < text.length()) {
                int newline = text.lastIndexOf('\n', end);
                if (newline > start) {
                    end = newline;
                }
            }
            parts.add(text.substring(start, end).trim());
            start = end;
        }
        parts.removeIf(String::isEmpty);
        return parts;
    }
}
