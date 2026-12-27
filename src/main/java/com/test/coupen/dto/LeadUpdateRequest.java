package com.test.coupen.dto;

import com.test.coupen.entity.LeadStatus;
import jakarta.validation.constraints.Size;

/** What an admin can change on a lead. A field left out stays as it is. */
public record LeadUpdateRequest(LeadStatus status, @Size(max = 4000) String notes) {
}
