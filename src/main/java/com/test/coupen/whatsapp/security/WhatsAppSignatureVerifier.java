package com.test.coupen.whatsapp.security;

import com.test.coupen.whatsapp.config.WhatsAppProperties;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Validates Meta's {@code X-Hub-Signature-256} header: {@code sha256=HMAC_SHA256(appSecret, rawBody)}.
 *
 * <p>Without this the webhook is an unauthenticated, internet-reachable endpoint that triggers
 * paid LLM calls and outbound messaging. The comparison is constant-time to avoid leaking the
 * expected digest through timing.</p>
 */
@Component
public class WhatsAppSignatureVerifier {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppSignatureVerifier.class);
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String SIGNATURE_PREFIX = "sha256=";

    private final WhatsAppProperties properties;

    public WhatsAppSignatureVerifier(WhatsAppProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    void warnIfDisabled() {
        if (!isEnabled()) {
            log.warn("WhatsApp webhook signature verification is DISABLED — 'whatsapp.app-secret' "
                    + "is not set. Do not run this configuration in production.");
        }
    }

    public boolean isEnabled() {
        return StringUtils.hasText(properties.getAppSecret());
    }

    /**
     * @param rawBody   the exact bytes Meta posted, before any deserialisation
     * @param signature value of the {@code X-Hub-Signature-256} header
     * @return true when verification is disabled or the signature matches
     */
    public boolean isValid(String rawBody, String signature) {
        if (!isEnabled()) {
            return true;
        }
        if (!StringUtils.hasText(signature) || !signature.startsWith(SIGNATURE_PREFIX)) {
            log.warn("Rejected webhook call: missing or malformed X-Hub-Signature-256 header.");
            return false;
        }
        if (rawBody == null) {
            return false;
        }

        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(
                    properties.getAppSecret().getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            byte[] expected = mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8));
            byte[] provided = HexFormat.of().parseHex(signature.substring(SIGNATURE_PREFIX.length()));

            boolean valid = MessageDigest.isEqual(expected, provided);
            if (!valid) {
                log.warn("Rejected webhook call: X-Hub-Signature-256 mismatch.");
            }
            return valid;
        } catch (IllegalArgumentException ex) {
            log.warn("Rejected webhook call: signature is not valid hex.");
            return false;
        } catch (Exception ex) {
            log.error("Signature verification errored — rejecting the request.", ex);
            return false;
        }
    }
}
