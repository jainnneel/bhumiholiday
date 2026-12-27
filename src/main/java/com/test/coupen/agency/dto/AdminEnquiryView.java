package com.test.coupen.agency.dto;

import java.math.BigDecimal;

/** A booking request with what only the admin may see. */
public record AdminEnquiryView(AgentEnquiryView enquiry, Long agentId, String agencyName, String contactPerson, String mobile,
                               String email, BigDecimal cost, BigDecimal profit) {
}
