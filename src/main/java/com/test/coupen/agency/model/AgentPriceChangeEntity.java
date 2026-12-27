package com.test.coupen.agency.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/** The price an enquiry had before our team changed it. */
@Entity
@Table(name = "agent_price_changes", indexes = @Index(name = "idx_agent_price_changes_enquiry_id", columnList = "enquiryId"))
@Getter
@Setter
@NoArgsConstructor
public class AgentPriceChangeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long enquiryId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal originalPrice;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal discount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal finalPrice;

    @Column(nullable = false)
    private Instant changedAt;

    /** Email of the admin. */
    @Column(nullable = false)
    private String changedBy;
}
