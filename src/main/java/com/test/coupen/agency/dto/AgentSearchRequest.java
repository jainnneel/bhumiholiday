package com.test.coupen.agency.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Same labels and date format as the public GET /find. There is no coupon in it: the server picks one. */
public record AgentSearchRequest(@NotBlank @Size(max = 200) String from, @NotBlank @Size(max = 200) String to,
                                 @NotNull @Size(max = 10) String date, int adults, int children) {
}
