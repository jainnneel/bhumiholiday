package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.ServiceType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What an agent asks us to book. Either a fare from a search ({@code fareRef}), or a rate we have
 * to look up ({@code service}, {@code trip} and {@code details}). A price is never part of it.
 *
 * @param passengerNames everyone on the flight, adults first. Needed with a {@code fareRef}.
 */
public record AgentBookingRequest(
        @NotNull @Pattern(regexp = "[0-9a-fA-F-]{36}", message = "is not valid") String requestId,
        @Pattern(regexp = "[0-9a-f]{32}-\\d{1,4}", message = "is not valid") String fareRef,
        ServiceType service,
        @Size(max = 200) String trip,
        @Size(max = 2000) String details,
        @Min(1) @Max(999) Integer travellers,
        @Size(max = 18) List<@Size(max = 100, message = "must be 100 letters or fewer") String> passengerNames) {
}
