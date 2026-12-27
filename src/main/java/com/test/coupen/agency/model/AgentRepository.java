package com.test.coupen.agency.model;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface AgentRepository extends JpaRepository<AgentEntity, Long> {

    Optional<AgentEntity> findByEmail(String email);

    List<AgentEntity> findAllByOrderByAppliedAtDesc();

    /** Held until the transaction ends, so two decisions on one agent follow each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AgentEntity a WHERE a.id = :id")
    Optional<AgentEntity> findForChange(Long id);

    /**
     * Applications that were rejected or never answered, once both the application and the last
     * decision are old enough. Blocked agents stay: without the record they could simply apply again.
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM AgentEntity a WHERE a.status IN ('PENDING', 'REJECTED') AND a.approvedAt IS NULL "
            + "AND a.appliedAt < :before AND (a.decidedAt IS NULL OR a.decidedAt < :before)")
    int deleteNotApprovedBefore(Instant before);
}
