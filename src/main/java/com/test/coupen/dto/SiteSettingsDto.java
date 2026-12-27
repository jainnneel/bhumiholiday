package com.test.coupen.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * @param replyMinutes  how fast we promise a first reply during office hours
 * @param holidays      days the office is closed, in India
 * @param trainsEnabled whether the website mentions trains at all
 */
public record SiteSettingsDto(
        @Min(value = 5, message = "must be at least 5") @Max(value = 240, message = "must be 240 or less")
        int replyMinutes,
        @NotNull @Size(max = 100, message = "can hold 100 days") List<@NotNull LocalDate> holidays,
        boolean trainsEnabled) {
}
