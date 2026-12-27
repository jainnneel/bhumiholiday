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

import java.time.Instant;

/**
 * A travel agency that applied for agent prices. Belongs to one account in users_bhumi, which may
 * have been a traveller's account before. No toString: it would put the PAN into logs.
 */
@Entity
@Table(name = "agents")
@Getter
@Setter
@NoArgsConstructor
public class AgentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    /** Same as on the account, in lower case. Sessions know people by email. */
    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = 150)
    private String agencyName;

    @Column(nullable = false, length = 100)
    private String contactPerson;

    /** Digits only, country code first. */
    @Column(nullable = false, length = 15)
    private String mobile;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(length = 15)
    private String gst;

    @Column(length = 10)
    private String pan;

    // Text rather than an enum column, for the reason given in LeadEntity.
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 20)
    private String status = AgentStatus.PENDING.name();

    @Column(nullable = false)
    private Instant appliedAt;

    /** First approval. Tells an unblocked agent from an applicant who was blocked before any decision. */
    private Instant approvedAt;

    private Instant decidedAt;

    /** Email of the admin who decided last. */
    private String decidedBy;

    public AgentStatus getStatus() {
        return AgentStatus.valueOf(status);
    }

    public void setStatus(AgentStatus status) {
        this.status = status.name();
    }

    /** "******234F", or null when no PAN was given. The full number never leaves the server. */
    public String getMaskedPan() {
        return pan == null ? null : "******" + pan.substring(pan.length() - 4);
    }
}
