package com.test.coupen.service;

import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.entity.LoginSessionEntity;
import com.test.coupen.repository.LoginSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

/**
 * Proves who a request comes from. The browser gets a random token after a correct OTP and
 * sends it back as {@code Authorization: Bearer <token>}. An email address in a request
 * proves nothing: anyone can type one.
 */
@Service
public class LoginSessionService {

    private static final String BEARER = "Bearer ";
    private static final int TOKEN_BYTES = 32;

    private final LoginSessionRepository loginSessionRepository;
    private final long sessionDays;
    private final SecureRandom random = new SecureRandom();

    public LoginSessionService(LoginSessionRepository loginSessionRepository,
                               @Value("${app.login-session.days:30}") long sessionDays) {
        this.loginSessionRepository = loginSessionRepository;
        this.sessionDays = sessionDays;
    }

    /** Call only after the OTP for this email was accepted. Returns the token for the browser. */
    public String start(String email) {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        LoginSessionEntity session = new LoginSessionEntity();
        session.setTokenHash(sha256(token));
        session.setEmail(email.toLowerCase(Locale.ROOT).trim());
        session.setExpiresAt(LocalDateTime.now().plusDays(sessionDays));
        loginSessionRepository.save(session);
        return token;
    }

    /**
     * Email of the signed-in customer.
     *
     * @param authorization the Authorization header, null when the request has none
     * @throws LoginRequiredException when the token is missing, unknown or expired
     */
    public String requireEmail(String authorization) {
        if (authorization == null || !authorization.startsWith(BEARER)) {
            throw new LoginRequiredException();
        }
        String tokenHash = sha256(authorization.substring(BEARER.length()).trim());
        return loginSessionRepository.findByTokenHashAndExpiresAtAfter(tokenHash, LocalDateTime.now())
                .map(LoginSessionEntity::getEmail)
                .orElseThrow(LoginRequiredException::new);
    }

    static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is part of every Java platform", e);
        }
    }
}
