package com.test.coupen.agency.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;

/**
 * @param fare       the airline's or hotel's price now, before any discount; null to keep the saved one
 * @param dropCoupon go ahead without the discount when the coupon is gone
 */
public record ConfirmRequest(@DecimalMin("1") @DecimalMax("99999999") BigDecimal fare, boolean dropCoupon) {
}
