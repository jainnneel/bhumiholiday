package com.test.coupen.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Someone who asked us about a trip. Saved before WhatsApp opens, so the enquiry is not lost
 * when they never press Send.
 */
@Entity
@Table(name = "leads", indexes = {
        @Index(name = "idx_leads_created_at", columnList = "createdAt"),
        @Index(name = "idx_leads_phone_created_at", columnList = "phone, createdAt")
})
@Getter
@Setter
@NoArgsConstructor
public class LeadEntity {

    private static final long FIRST_NUMBER = 10_000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Made by the browser and sent again on a retry, so one enquiry is saved once. */
    @Column(nullable = false, unique = true, length = 36)
    private String requestId;

    // Text rather than an enum column: for an enum Hibernate adds a CHECK with today's values, and
    // ddl-auto=update never changes it, so the database would refuse a value added later.
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String source;

    /** The package the visitor was reading, e.g. "vietnam". */
    @Column(length = 60)
    private String packageSlug;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String status = LeadStatus.NEW.name();

    /** Null when the form does not ask. */
    private Boolean hasQuote;

    @Column(length = 120)
    private String fromPlace;

    @Column(length = 120)
    private String toPlace;

    /** "2027-03", or null for "Not sure yet". */
    @Column(length = 7)
    private String travelMonth;

    /** Rupees. */
    @Column(precision = 12, scale = 2)
    private BigDecimal quotedPrice;

    /** Rupees. */
    @Column(precision = 12, scale = 2)
    private BigDecimal budget;

    private Integer travellers;

    @Column(nullable = false)
    private boolean checkTrains;

    @Column(nullable = false, length = 100)
    private String name;

    /** Digits only, country code first: 919876543210. */
    @Column(nullable = false, length = 15)
    private String phone;

    @Column(length = 150)
    private String email;

    /** What the group, contact and flight forms ask beyond the fields above. */
    @Column(columnDefinition = "TEXT")
    private String details;

    /** The reply time we showed this customer. */
    @Column(length = 120)
    private String replyPromise;

    /** The same as a moment. Empty on leads from before this column existed. */
    private Instant replyBy;

    /** The words the customer agreed to, and when. */
    @Column(nullable = false, length = 300)
    private String consentText;

    @Column(nullable = false)
    private Instant consentAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /** First change to {@link LeadStatus#CONTACTED}. Never overwritten. */
    private Instant contactedAt;

    @Column(columnDefinition = "TEXT")
    private String notes;

    public LeadSource getSource() {
        return LeadSource.valueOf(source);
    }

    public void setSource(LeadSource source) {
        this.source = source.name();
    }

    public LeadStatus getStatus() {
        return LeadStatus.valueOf(status);
    }

    public void setStatus(LeadStatus status) {
        this.status = status.name();
    }

    /** "ENQ-10001". Not "BH…": coupon codes start with that. */
    public String getEnquiryNumber() {
        return numberOf(id);
    }

    public static String numberOf(Long id) {
        return "ENQ-" + (FIRST_NUMBER + id);
    }

    /** The id behind the digits of an enquiry number, or null when they cannot be one. */
    public static Long idFromNumber(String digits) {
        if (digits == null || !digits.matches("\\d{5,12}")) {
            return null;
        }
        long id = Long.parseLong(digits) - FIRST_NUMBER;
        return id > 0 ? id : null;
    }
}
