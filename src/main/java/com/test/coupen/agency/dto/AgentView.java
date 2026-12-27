package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentStatus;

import java.time.Instant;

/** An agent as shown to themselves and to the admin. The PAN is masked for both. */
public record AgentView(Long id, String email, String agencyName, String contactPerson, String mobile, String city,
                        String gst, String maskedPan, AgentStatus status, Instant appliedAt, Instant approvedAt) {

    public static AgentView from(AgentEntity agent) {
        return new AgentView(agent.getId(), agent.getEmail(), agent.getAgencyName(), agent.getContactPerson(),
                agent.getMobile(), agent.getCity(), agent.getGst(), agent.getMaskedPan(), agent.getStatus(),
                agent.getAppliedAt(), agent.getApprovedAt());
    }
}
