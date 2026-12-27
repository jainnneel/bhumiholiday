package com.test.coupen.agency.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * A discount for one agent or one group of agents. Kept apart from the traveller coupons
 * (CoupenEntity) on purpose: the traveller search and coupon check only know that table, so an
 * agent code can never work there.
 */
@Entity
@Table(name = "agent_coupons")
@Getter
@Setter
@NoArgsConstructor
public class AgentCouponEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Upper case. */
    @Column(nullable = false, unique = true, length = 40)
    private String code;

    /** Exactly one of agentId and groupId is set. */
    private Long agentId;

    private Long groupId;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String service;

    /** True: {@link #value} is a percentage. False: it is rupees. */
    @Column(nullable = false)
    private boolean percentage;

    /** Rupees off for each adult and child instead of once per booking. Only for amounts in rupees. */
    @Column(nullable = false)
    private boolean perPassenger;

    // "value" is a reserved word in some databases.
    @Column(name = "discount_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal value;

    /** Rupees for the whole booking. Null: no limit of its own. */
    @Column(precision = 12, scale = 2)
    private BigDecimal maxDiscount;

    /** Rupees for the whole booking, before the discount. */
    @Column(precision = 12, scale = 2)
    private BigDecimal minBookingValue;

    @Column(nullable = false)
    private LocalDate startDate;

    /** The last day it works, in India. */
    @Column(nullable = false)
    private LocalDate endDate;

    /** Bookings by all agents together. Null: no limit. */
    private Integer totalLimit;

    private Integer limitPerAgent;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public ServiceType getService() {
        return ServiceType.valueOf(service);
    }

    public void setService(ServiceType service) {
        this.service = service.name();
    }

    public boolean worksOn(LocalDate day) {
        return active && !day.isBefore(startDate) && !day.isAfter(endDate);
    }
}
