package com.test.coupen.dto;

import com.test.coupen.entity.LeadSource;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Sent by every form that asks us about a trip. Money is in rupees.
 *
 * @param requestId     made by the browser, the same on every retry of one enquiry
 * @param replyPromise  the reply time the visitor saw, in words, and {@code replyBy} as a moment
 * @param tripReference hidden from people. Filled in means a program filled in the form.
 */
public record LeadRequest(
        @NotNull @Pattern(regexp = "[0-9a-fA-F-]{36}", message = "is not valid") String requestId,
        @NotNull LeadSource source,
        @Pattern(regexp = "[a-z0-9-]{1,60}", message = "is not valid") String packageSlug,
        Boolean hasQuote,
        @Size(max = 120) String from,
        @Size(max = 120) String to,
        @Pattern(regexp = "20\\d{2}-(0[1-9]|1[0-2])", message = "is not a month") String travelMonth,
        @DecimalMin("1") @DecimalMax("99999999") BigDecimal quotedPrice,
        @DecimalMin("1") @DecimalMax("99999999") BigDecimal budget,
        @Min(1) @Max(999) Integer travellers,
        boolean checkTrains,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 25) String phone,
        @Email @Size(max = 150) String email,
        @Size(max = 3000) String details,
        @AssertTrue(message = "is needed before we can contact you") boolean consent,
        @NotBlank @Size(max = 300) String consentText,
        @Size(max = 120) String replyPromise,
        @Size(max = 0, message = "must be empty") String tripReference,
        Instant replyBy) {
}
