package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.ServiceType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;

/** A new agent coupon. The fields are explained on AgentCouponEntity. */
public record AgentCouponRequest(
        @NotNull @Pattern(regexp = "[A-Za-z0-9_-]{3,40}", message = "needs 3 to 40 letters or numbers, without spaces") String code,
        Long agentId,
        Long groupId,
        @NotNull ServiceType service,
        boolean percentage,
        boolean perPassenger,
        @NotNull @DecimalMin(value = "0.01", message = "must be more than 0") @DecimalMax("9999999") BigDecimal value,
        @DecimalMin("1") @DecimalMax("9999999") BigDecimal maxDiscount,
        @DecimalMin("1") @DecimalMax("99999999") BigDecimal minBookingValue,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        @Min(1) @Max(100000) Integer totalLimit,
        @Min(1) @Max(100000) Integer limitPerAgent) {
}
