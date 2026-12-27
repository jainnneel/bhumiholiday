package com.test.coupen.agency.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** The ticket or voucher of an issued booking. A table of its own, so that lists do not load the files. */
@Entity
@Table(name = "agent_tickets")
@Getter
@Setter
@NoArgsConstructor
public class AgentTicketEntity {

    /** One file for each booking. A new one replaces it. */
    @Id
    private Long enquiryId;

    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] pdf;

    @Column(nullable = false)
    private Instant savedAt;
}
