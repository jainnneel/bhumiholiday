package com.test.coupen.dto;

import com.test.coupen.entity.LeadEntity;
import com.test.coupen.entity.LeadSource;
import com.test.coupen.entity.LeadStatus;

import java.math.BigDecimal;
import java.time.Instant;

/** A lead as the admin sees it. Never send this from a public endpoint. */
public record LeadView(
        Long id, String enquiryNumber, LeadSource source, String packageSlug, LeadStatus status,
        Boolean hasQuote, String from, String to, String travelMonth, BigDecimal quotedPrice,
        BigDecimal budget, Integer travellers, boolean checkTrains, String name, String phone,
        String email, String details, String replyPromise, String consentText, Instant consentAt,
        Instant createdAt, Instant contactedAt, String notes) {

    public static LeadView from(LeadEntity lead) {
        return new LeadView(lead.getId(), lead.getEnquiryNumber(), lead.getSource(), lead.getPackageSlug(),
                lead.getStatus(), lead.getHasQuote(), lead.getFromPlace(), lead.getToPlace(),
                lead.getTravelMonth(), lead.getQuotedPrice(), lead.getBudget(), lead.getTravellers(),
                lead.isCheckTrains(), lead.getName(), lead.getPhone(), lead.getEmail(), lead.getDetails(),
                lead.getReplyPromise(), lead.getConsentText(), lead.getConsentAt(), lead.getCreatedAt(),
                lead.getContactedAt(), lead.getNotes());
    }
}
