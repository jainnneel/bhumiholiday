package com.test.coupen.resources;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.dto.WhatsAppWebhookRequest;
import com.test.coupen.whatsapp.config.WhatsAppProperties;
import com.test.coupen.whatsapp.security.WhatsAppSignatureVerifier;
import com.test.coupen.whatsapp.service.WhatsAppConversationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;

/**
 * WhatsApp Cloud API webhook.
 *
 * <p>Transport only: verify, acknowledge, hand off. All conversation logic lives in
 * {@link WhatsAppConversationService}.</p>
 *
 * <p>The body is taken as a raw {@code String} rather than a bound DTO because the
 * {@code X-Hub-Signature-256} HMAC is computed over the exact bytes Meta sent — deserialising
 * first would destroy the ability to verify it.</p>
 */
@RestController
@RequestMapping("/webhook")
public class WhatsAppWebhook {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppWebhook.class);
    private static final String SIGNATURE_HEADER = "X-Hub-Signature-256";

    private final WhatsAppConversationService conversationService;
    private final WhatsAppSignatureVerifier signatureVerifier;
    private final WhatsAppProperties properties;
    private final ObjectMapper objectMapper;

    public WhatsAppWebhook(WhatsAppConversationService conversationService,
                           WhatsAppSignatureVerifier signatureVerifier,
                           WhatsAppProperties properties,
                           ObjectMapper objectMapper) {
        this.conversationService = conversationService;
        this.signatureVerifier = signatureVerifier;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    /**
     * Meta's subscription handshake. Called once when the webhook URL is registered.
     */
    @GetMapping("/test")
    public ResponseEntity<String> verifyWebhook(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.challenge", required = false) String challenge,
            @RequestParam(name = "hub.verify_token", required = false) String verifyToken) {

        log.info("Webhook verification requested | mode={}", mode);

//        if (!StringUtils.hasText(properties.getVerifyToken())) {
//            log.error("Webhook verification rejected — 'whatsapp.verify-token' is not configured.");
//            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Verification not configured");
//        }
//        if ("subscribe".equals(mode) && constantTimeEquals(properties.getVerifyToken(), verifyToken)) {
//            return ResponseEntity.ok(challenge);
//        }

        HashMap<Object, Object> objectObjectHashMap = new HashMap<>();
//        objectObjectHashMap

        log.warn("Webhook verification rejected — token mismatch.");
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Invalid Verify Token");
    }

    /**
     * Inbound events.
     *
     * <p>Always answers 200 once the request is authenticated, even if downstream processing
     * subsequently fails. A non-2xx makes Meta redeliver the same message, which would
     * duplicate work and eventually get the webhook disabled — retrying an LLM turn is not
     * something Meta should be driving.</p>
     */
    @PostMapping("/test")
    public ResponseEntity<Void> webhook(
            @RequestBody(required = false) String rawBody,
            @RequestHeader(value = SIGNATURE_HEADER, required = false) String signature) {

        if (!StringUtils.hasText(rawBody)) {
            return ResponseEntity.ok().build();
        }
        if (rawBody.getBytes(StandardCharsets.UTF_8).length > properties.getMaxPayloadBytes()) {
            log.warn("Rejected oversized webhook payload | bytes={}",
                    rawBody.getBytes(StandardCharsets.UTF_8).length);
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).build();
        }
        if (!signatureVerifier.isValid(rawBody, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        WhatsAppWebhookRequest request;
        try {
            request = objectMapper.readValue(rawBody, WhatsAppWebhookRequest.class);
        } catch (Exception ex) {
            // Malformed body: acknowledge so Meta stops retrying something that can never parse.
            log.error("Unable to deserialise WhatsApp webhook payload", ex);
            return ResponseEntity.ok().build();
        }

        // Fire-and-forget: an LLM turn takes far longer than Meta's ack window.
        conversationService.handleAsync(request);

        return ResponseEntity.ok().build();
    }

    private boolean constantTimeEquals(String expected, String provided) {
        if (provided == null) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8));
    }
}
