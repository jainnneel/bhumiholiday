package com.test.coupen.resources;

import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.auth.UserProfileResponse;
import com.test.coupen.entity.CoupenEntity;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.UserRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.CoupenService;
import com.test.coupen.service.LoginSessionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/user")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupenService coupenService;

    @Autowired
    private LoginSessionService loginSessionService;

    @Autowired
    private AdminAccessService adminAccessService;

    @Autowired
    private AgentRepository agentRepository;

    // ── GET /user/profile ──────────────────────────────────────────────────────
    /**
     * The signed-in person's profile including their assigned coupon.
     * Used by the frontend after login to hydrate auth context.
     */
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        // From the session, not from the ?email= older pages still send.
        String email = loginSessionService.requireEmail(authorization);
        boolean admin = adminAccessService.isAdmin(email);

        Optional<UserEntity> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            // An admin does not need a customer account.
            return admin
                ? ResponseEntity.ok(UserProfileResponse.adminWithoutAccount(email))
                : ResponseEntity.status(404).body(Map.of("success", false, "message", "User not found"));
        }

        UserEntity user = userOpt.get();

        // Look up the coupon associated with this user
        CoupenEntity coupon = null;
        if (user.getCoupenCode() != null && !user.getCoupenCode().isBlank()) {
            coupon = coupenService.getCoupenByCoupenCode(user.getCoupenCode()).orElse(null);
        }

        UserProfileResponse profile = UserProfileResponse.from(user, coupon, admin);
        agentRepository.findByEmail(email).ifPresent(agent -> profile.setAgentStatus(agent.getStatus().name()));
        return ResponseEntity.ok(profile);
    }

    // ── GET /user/coupon ───────────────────────────────────────────────────────
    /**
     * Just the signed-in person's coupon — used by the frontend coupon auto-fetch.
     */
    @GetMapping("/coupon")
    public ResponseEntity<?> getUserCoupon(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        String email = loginSessionService.requireEmail(authorization);

        Optional<UserEntity> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404)
                .body(Map.of("success", false, "message", "User not found"));
        }

        UserEntity user = userOpt.get();
        if (user.getCoupenCode() == null || user.getCoupenCode().isBlank()) {
            return ResponseEntity.status(404)
                .body(Map.of("success", false, "message", "No coupon assigned to this user"));
        }

        CoupenEntity coupon = coupenService.getCoupenByCoupenCode(user.getCoupenCode()).orElse(null);
        if (coupon == null) {
            return ResponseEntity.status(404)
                .body(Map.of("success", false, "message", "Coupon not found"));
        }

        return ResponseEntity.ok(coupon);
    }
}
