package com.test.coupen.agency.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** Limits for agent discounts. One row, with id 1. Never part of the public site settings. */
@Entity
@Table(name = "agency_settings")
@Getter
@Setter
@NoArgsConstructor
public class AgencySettingsEntity {

    public static final long ONLY_ID = 1L;

    @Id
    private Long id = ONLY_ID;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal maxFlightPercent;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal maxHotelPercent;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal maxPackagePercent;

    /** Rupees per booking. Null: no warning. */
    @Column(precision = 12, scale = 2)
    private BigDecimal minProfit;

    @Column(nullable = false)
    private int fareMinutes;

    @Column(nullable = false)
    private int enquiryHours;
}
