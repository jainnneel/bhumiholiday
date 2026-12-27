package com.test.coupen.agency.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The application form. The email is not in it: it comes from the sign-in, which proved it. */
public record AgentApplication(
        @NotBlank(message = "is needed") @Size(max = 150) String agencyName,
        @NotBlank(message = "is needed") @Size(max = 100) String contactPerson,
        @NotBlank(message = "is needed") @Size(max = 25) String mobile,
        @NotBlank(message = "is needed") @Size(max = 80) String city,
        @Pattern(regexp = "|[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]", message = "does not look like a GST number") String gst,
        @Pattern(regexp = "|[A-Z]{5}[0-9]{4}[A-Z]", message = "does not look like a PAN") String pan) {

    /** Keeps the PAN and GST number out of logs. */
    @Override
    public String toString() {
        return "AgentApplication[" + agencyName + "]";
    }
}
