package com.test.coupen.agency.model;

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

/** A booking request from an agent. This record is the correct one, not the WhatsApp text. */
@Entity
@Table(name = "agent_enquiries", indexes = {
        @Index(name = "idx_agent_enquiries_agent_id", columnList = "agentId, id"),
        @Index(name = "idx_agent_enquiries_coupon_id", columnList = "couponId, couponState"),
        @Index(name = "idx_agent_enquiries_status", columnList = "status, expiresAt")
})
@Getter
@Setter
@NoArgsConstructor
public class AgentEnquiryEntity {

    private static final long FIRST_NUMBER = 10_000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Made by the browser and sent again on a retry, so one request is saved once. */
    @Column(nullable = false, unique = true, length = 36)
    private String requestId;

    @Column(nullable = false)
    private Long agentId;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String service;

    /** "Ahmedabad to New Delhi" or "Goa". */
    @Column(nullable = false, length = 250)
    private String trip;

    /** Flight, times and travel date, or what the agent wrote about the hotel or package. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String details;

    /** One name on each line, adults first. Empty for hotels and packages, and on older requests. */
    @Column(columnDefinition = "TEXT")
    private String passengerNames;

    /** The airline's booking code, or several, or the reference of a hotel. Entered when it is issued. */
    @Column(length = 120)
    private String pnr;

    /** Adults and children, who count for a discount per passenger. */
    @Column(nullable = false)
    private int passengers;

    // Rupees. Empty until our team enters a price, for hotels, packages and flights abroad.
    @Column(precision = 12, scale = 2)
    private BigDecimal originalPrice;

    /** The part of the original price that is for infants, who get no discount. */
    @Column(precision = 12, scale = 2)
    private BigDecimal infantFare;

    @Column(precision = 12, scale = 2)
    private BigDecimal discount;

    @Column(precision = 12, scale = 2)
    private BigDecimal finalPrice;

    private Long couponId;

    /** As it was when the price was made. */
    @Column(length = 40)
    private String couponCode;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String couponState = CouponState.NONE.name();

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String status = EnquiryStatus.SENT.name();

    /** Until our team answers. After that it no longer runs out by itself. */
    @Column(nullable = false)
    private Instant expiresAt;

    /** What we pay the supplier. For the admin only: never send it to an agent. */
    @Column(precision = 12, scale = 2)
    private BigDecimal cost;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant issuedAt;

    /** "AGT-10001" */
    public String getNumber() {
        return "AGT-" + (FIRST_NUMBER + id);
    }

    public ServiceType getService() {
        return ServiceType.valueOf(service);
    }

    public void setService(ServiceType service) {
        this.service = service.name();
    }

    public CouponState getCouponState() {
        return CouponState.valueOf(couponState);
    }

    public void setCouponState(CouponState state) {
        this.couponState = state.name();
    }

    public EnquiryStatus getStatus() {
        return EnquiryStatus.valueOf(status);
    }

    public void setStatus(EnquiryStatus status) {
        this.status = status.name();
    }

    /** What we earn, or null while the cost is not known. */
    public BigDecimal getProfit() {
        return cost == null || finalPrice == null ? null : finalPrice.subtract(cost);
    }
}
