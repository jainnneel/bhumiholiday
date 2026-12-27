package com.test.coupen.agency.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.domain.Persistable;

import java.time.Instant;

/**
 * The fares one search showed an agent. A booking request names one of them, so the price always
 * comes from here and never from the browser.
 */
@Entity
@Table(name = "agent_searches", indexes = @Index(name = "idx_agent_searches_expires_at", columnList = "expiresAt"))
@Getter
@Setter
@NoArgsConstructor
public class AgentSearchEntity implements Persistable<String> {

    /** Random, so nobody can guess another agent's search. */
    @Id
    @Column(length = 32)
    private String id;

    @Column(nullable = false)
    private Long agentId;

    @Column(nullable = false)
    private Instant expiresAt;

    /** JSON list of {@link com.test.coupen.agency.service.RememberedFare}, in the order shown. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String fares;

    /** The id is set by us, which JPA would otherwise take for a row that exists already. */
    @Override
    public boolean isNew() {
        return true;
    }
}
