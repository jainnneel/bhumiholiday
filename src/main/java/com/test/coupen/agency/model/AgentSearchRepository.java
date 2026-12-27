package com.test.coupen.agency.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface AgentSearchRepository extends JpaRepository<AgentSearchEntity, String> {

    Optional<AgentSearchEntity> findByIdAndAgentId(String id, Long agentId);

    @Modifying
    @Transactional
    @Query("DELETE FROM AgentSearchEntity s WHERE s.expiresAt < :moment")
    int deleteExpiredBefore(Instant moment);
}
