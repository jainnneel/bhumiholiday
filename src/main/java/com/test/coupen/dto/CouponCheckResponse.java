package com.test.coupen.dto;

/**
 * Answer to "can this coupon code be used?" from {@code GET /coupen/validate}.
 *
 * <p>Says only yes or no. The discount itself is worked out per fare by {@code GET /find/...}.</p>
 */
public record CouponCheckResponse(boolean valid) {
}
