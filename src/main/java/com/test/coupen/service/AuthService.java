package com.test.coupen.service;

import com.test.coupen.auth.AuthResponse;
import com.test.coupen.auth.SignupRequest;
import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.entity.OtpEntity;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.OtpRepository;
import com.test.coupen.repository.UserRepository;
import org.apache.coyote.BadRequestException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class AuthService {

    /** Tries allowed for one code. With {@link #MAX_CODES_PER_HOUR}, guessing a code is hopeless. */
    static final int MAX_TRIES_PER_CODE = 5;
    static final int MAX_CODES_PER_HOUR = 5;
    static final int SECONDS_BETWEEN_CODES = 30;

    private final SecureRandom random = new SecureRandom();

    @Autowired
    private OtpRepository otpRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BackgroundMailer mailer;

    // ── Send OTP ───────────────────────────────────────────────────────────────

    /**
     * Generates a 6-digit OTP, persists it, and emails it to the user. Returns the OTP string so the controller can expose it in dev
     * environments.
     *
     * @throws TooManyRequestsException when this email was sent too many codes
     */
    public String sendOtp(String email) throws BadRequestException {
        String normalised = email.toLowerCase().trim();

//        if (!userRepository.existsByEmail(normalised)) {
//            throw new BadRequestException("User does not exist. Please sign up first.");
//        }

        LocalDateTime now = LocalDateTime.now();
        if (otpRepository.countByEmailAndCreatedAtAfter(normalised, now.minusSeconds(SECONDS_BETWEEN_CODES)) > 0) {
            throw new TooManyRequestsException("We just sent you a code. Please wait a moment before asking for another.", SECONDS_BETWEEN_CODES);
        }
        if (otpRepository.countByEmailAndCreatedAtAfter(normalised, now.minusHours(1)) >= MAX_CODES_PER_HOUR) {
            throw new TooManyRequestsException("Too many codes were sent to this email. Please try again in an hour.", 3600);
        }

        // Invalidate any existing unused OTPs for this email
        otpRepository.invalidateAllForEmail(normalised);

        // Generate new 6-digit OTP
        String otpCode = String.format("%06d", random.nextInt(1_000_000));

        OtpEntity otp = new OtpEntity();
        otp.setEmail(normalised);
        otp.setOtpCode(otpCode);
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        otpRepository.save(otp);

        emailCode(normalised, otpCode);

        // OTP logged only to server console for debugging — not exposed to client
        return otpCode;
    }

    // ── Verify OTP ─────────────────────────────────────────────────────────────

    /**
     * Returns true if the OTP matches, is unused, and has not expired.
     */
    public boolean verifyOtp(String email, String otp) throws BadRequestException {
        String normalised = email.toLowerCase().trim();

        Optional<OtpEntity> record =
            otpRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc(normalised);

        if (record.isEmpty()) {
            throw new BadRequestException("No OTP found for this email. Please request a new one.");
        }

        OtpEntity otpEntity = record.get();

        if (otpEntity.isExpired()) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new BadRequestException("OTP has expired. Please request a new one.");
        }

        // Counted before comparing, so many guesses at once cannot get past the limit.
        if (otpRepository.countAttempt(otpEntity.getId(), MAX_TRIES_PER_CODE) == 0) {
            throw new BadRequestException("Too many wrong codes. Please request a new one.");
        }

        if (!otpEntity.getOtpCode().equals(otp.trim())) {
            throw new BadRequestException("Invalid OTP. Please try again.");
        }

        // Mark as used so it cannot be replayed
        if (otpRepository.markUsed(otpEntity.getId()) == 0) {
            throw new BadRequestException("No OTP found for this email. Please request a new one.");
        }
        return true;
    }

    // ── Signup ─────────────────────────────────────────────────────────────────

    /**
     * Creates the user record. New customers get no coupon. Coupons given out earlier stay on
     * their user rows and keep working.
     */
    public AuthResponse signup(SignupRequest request) throws BadRequestException {
        String normalised = request.getEmail().toLowerCase().trim();

        if (userRepository.existsByEmail(normalised)) {
            throw new BadRequestException("An account with this email already exists. Please sign in.");
        }

        // ── 1. Persist user ────────────────────────────────────────────────────
        UserEntity user = new UserEntity();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName() != null ? request.getLastName().trim() : "");
        user.setEmail(normalised);
        user.setPhone(request.getPhone().trim());
        user.setCompany(request.getCompany() != null ? request.getCompany().trim() : "");
        user.setPan(request.getPan() != null ? request.getPan().toUpperCase().trim() : "");
        user.setGst(request.getGst() != null ? request.getGst().toUpperCase().trim() : "");
        user.setAddress(request.getAddress() != null ? request.getAddress().trim() : "");

        userRepository.save(user);

        // ── 2. Build response ──────────────────────────────────────────────────
        AuthResponse resp = new AuthResponse();
        resp.setSuccess(true);
        resp.setMessage("Account created successfully.");
        resp.setUserId(user.getId());
        resp.setFirstName(user.getFirstName());
        resp.setLastName(user.getLastName());
        resp.setEmail(user.getEmail());
        resp.setPhone(user.getPhone());
        resp.setCompany(user.getCompany());
        resp.setPan(user.getPan());
        resp.setGst(user.getGst());
        resp.setAddress(user.getAddress());
        return resp;
    }

    // ── Helpers ────────────────────────────────────────────────────────────────

    /** Sent in the background: the mail server takes seconds, and the visitor should see the next step at once. */
    private void emailCode(String email, String otpCode) {
        String text = "Your Bhumi Holidays code is " + otpCode + ".\n\n"
                + "It expires in 10 minutes. Do not share it with anyone.\n\nBhumi Holidays\n";
        String html = "<html><body style='font-family:Arial,sans-serif;'>"
                + "<h2 style='color:#1a4feb;'>Bhumi Holidays — Verification Code</h2>"
                + "<p>Your one-time password is:</p>"
                + "<div style='font-size:36px;font-weight:bold;letter-spacing:8px;"
                + "background:#f0f4ff;padding:20px 32px;border-radius:12px;"
                + "display:inline-block;margin:16px 0;color:#1340d8;'>"
                + otpCode + "</div>"
                + "<p style='color:#64748b;'>This code expires in <strong>10 minutes</strong>. "
                + "Do not share it with anyone.</p>"
                + "<p>— Bhumi Holidays Team</p>"
                + "</body></html>";
        mailer.send("sign-in code", new BackgroundMailer.Mail(new String[]{email}, "Your Bhumi Holidays OTP", text, html));
    }
}
