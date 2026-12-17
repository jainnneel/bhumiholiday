package com.test.coupen.resources;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

/**
 * Local stand-in for a Woohoo-style check-balance page, for learning and tests only. Active only
 * under the {@code woohoo-test} profile. It uses Google's published reCAPTCHA v2 TEST keys, which
 * always verify, so no real provider is involved. Card ending 0 → invalid; otherwise the balance is
 * the last three digits.
 */
@Profile("woohoo-test")
@RestController
public class WoohooTestSiteController {

    /** Google's documented test secret; never valid for a real site. */
    private static final String TEST_SECRET = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";
    private static final String VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

    private final RestClient client = RestClient.create();

    @GetMapping(value = "/en-in/CheckBalance", produces = MediaType.TEXT_HTML_VALUE)
    public byte[] page() throws IOException {
        return new ClassPathResource("woohoo-test/CheckBalance.html").getContentAsByteArray();
    }

    @PostMapping("/balance")
    public ResponseEntity<Map<String, Object>> balance(@RequestBody Map<String, String> body) {
        String token = body.get("captchaResponse");
        if (token == null || token.isBlank() || !captchaPassed(token)) {
            return ResponseEntity.badRequest().body(Map.of("message", "CAPTCHA verification failed"));
        }
        String card = body.getOrDefault("cardNumber", "");
        if (card.length() < 8 || card.endsWith("0")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid card number or PIN"));
        }
        return ResponseEntity.ok(Map.of("balance", new BigDecimal(card.substring(card.length() - 3))));
    }

    private boolean captchaPassed(String token) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("secret", TEST_SECRET);
        form.add("response", token);
        Map<?, ?> result = client.post().uri(VERIFY_URL)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(Map.class);
        return result != null && Boolean.TRUE.equals(result.get("success"));
    }
}
