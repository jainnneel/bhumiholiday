package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.ServiceType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * @param maxFlightPercent the most any discount can take off a flight, whatever the coupon says.
 *                         0 means no agent discount on flights at all. Same for the next two.
 * @param minProfit        rupees per booking; null for no warning
 * @param fareMinutes      how long an agent can send a request for a fare they were shown
 * @param enquiryHours     how long a request waits for our answer
 */
public record AgencySettingsDto(
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal maxFlightPercent,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal maxHotelPercent,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal maxPackagePercent,
        @DecimalMin("0") @DecimalMax("9999999") BigDecimal minProfit,
        @Min(value = 5, message = "must be at least 5") @Max(value = 240, message = "must be 240 or less") int fareMinutes,
        @Min(value = 1, message = "must be at least 1") @Max(value = 168, message = "must be 168 or less") int enquiryHours) {

    public BigDecimal maxPercent(ServiceType service) {
        return switch (service) {
            case FLIGHT -> maxFlightPercent;
            case HOTEL -> maxHotelPercent;
            case PACKAGE -> maxPackagePercent;
        };
    }
}
