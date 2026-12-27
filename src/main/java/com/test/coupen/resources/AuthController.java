package com.test.coupen.resources;

import com.test.coupen.auth.AuthResponse;
import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.auth.SendOtpRequest;
import com.test.coupen.auth.SignupRequest;
import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.auth.VerifyOtpRequest;
import com.test.coupen.service.AuthService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.RequestLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.apache.coyote.BadRequestException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private LoginSessionService loginSessionService;

    @Autowired
    private RequestLimiter requestLimiter;

    // ── POST /auth/send-otp ────────────────────────────────────────────────────
    /**
     * Generates a 6-digit OTP, stores it in the DB, and sends it to the user's
     * email (if JavaMailSender is configured). In development the OTP is also
     * returned in the response body so the frontend can surface it in a toast.
     */
    @PostMapping("/send-otp")
    public ResponseEntity<Map<String, Object>> sendOtp(
            @RequestBody @Valid SendOtpRequest request, HttpServletRequest http) {
        try {
            if (!requestLimiter.allow("send-otp", http, 30, Duration.ofMinutes(10))) {
                throw new TooManyRequestsException("Too many codes requested. Please try again in 10 minutes.", 600);
            }
            String otp = authService.sendOtp(request.getEmail());

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "OTP sent to " + request.getEmail()
            ));
        } catch (TooManyRequestsException ex) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of(
                "success", false,
                "message", ex.getMessage(),
                "retryAfterSeconds", ex.getRetryAfterSeconds()
            ));
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", ex.getMessage() != null ? ex.getMessage() : "Failed to send OTP"
            ));
        }
    }

    // ── POST /auth/verify-otp ──────────────────────────────────────────────────
    /**
     * Validates the OTP. On success the frontend may proceed to the signup or
     * login step. The OTP is marked as used so it cannot be replayed.
     * The returned token is what the ticket endpoints accept as proof of sign-in.
     */
    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, Object>> verifyOtp(
            @RequestBody @Valid VerifyOtpRequest request) {
        try {
            authService.verifyOtp(request.getEmail(), request.getOtp());
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "OTP verified successfully",
                "token", loginSessionService.start(request.getEmail())
            ));
        } catch (BadRequestException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", ex.getMessage()
            ));
        } catch (Exception ex) {
            return ResponseEntity.internalServerError().body(Map.of(
                "success", false,
                "message", "Verification failed. Please try again."
            ));
        }
    }

    // ── POST /auth/signup ──────────────────────────────────────────────────────
    /**
     * Creates the user account and auto-generates a personal FLAT 4% coupon.
     * The coupon object is returned in the response so the frontend can store it
     * in context and show the CouponSuccess page.
     */
    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid SignupRequest request) {
        // The sign-in token exists only after the OTP for that email was right. Without this check
        // anyone could create an account in someone else's name by calling this address directly.
        if (!isVerified(authorization, request.getEmail())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(AuthResponse.error("Please verify your email with the code we send you, then sign up."));
        }
        try {
            AuthResponse resp = authService.signup(request);
            return ResponseEntity.ok(resp);
        } catch (BadRequestException ex) {
            return ResponseEntity.badRequest().body(AuthResponse.error(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.internalServerError()
                .body(AuthResponse.error("Signup failed. Please try again."));
        }
    }

    private boolean isVerified(String authorization, String email) {
        try {
            return loginSessionService.requireEmail(authorization).equalsIgnoreCase(email.trim());
        } catch (LoginRequiredException e) {
            return false;
        }
    }
}
