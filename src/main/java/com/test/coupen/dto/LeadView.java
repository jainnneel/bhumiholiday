package com.test.coupen.dto;

import com.test.coupen.entity.LeadEntity;
import com.test.coupen.entity.LeadSource;
import com.test.coupen.entity.LeadStatus;
import com.test.coupen.service.DisplayText;

import java.math.BigDecimal;
import java.time.Instant;

/** A lead as the admin sees it. Never send this from a public endpoint. */
public record LeadView(
        Long id, String enquiryNumber, LeadSource source, String packageSlug, LeadStatus status,
        Boolean hasQuote, String from, String to, String travelMonth, BigDecimal quotedPrice,
        BigDecimal budget, Integer travellers, boolean checkTrains, String name, String phone,
        String email, String details, String replyPromise, String consentText, Instant consentAt,
        Instant createdAt, Instant contactedAt, String notes, Instant replyBy, String sameNumberAs) {

    /** @param sameNumberAs number of the lead this customer sent before this one, or null */
    public static LeadView from(LeadEntity lead, String sameNumberAs) {
        return new LeadView(lead.getId(), lead.getEnquiryNumber(), lead.getSource(), lead.getPackageSlug(),
                lead.getStatus(), lead.getHasQuote(), lead.getFromPlace(), lead.getToPlace(),
                lead.getTravelMonth(), lead.getQuotedPrice(), lead.getBudget(), lead.getTravellers(),
                lead.isCheckTrains(), lead.getName(), lead.getPhone(), lead.getEmail(), lead.getDetails(),
                lead.getReplyPromise(), lead.getConsentText(), lead.getConsentAt(), lead.getCreatedAt(),
                lead.getContactedAt(), lead.getNotes(), lead.getReplyBy(), sameNumberAs);
    }

    /** When we promised to reply, with its date: "tomorrow" means something else the day after. */
    public String replyPromised() {
        if (replyBy != null) {
            return DisplayText.moment(replyBy);
        }
        return replyPromise == null ? null : replyPromise + ", as seen on " + DisplayText.moment(createdAt);
    }
}
