package com.test.coupen.agency.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgentGroupRepository extends JpaRepository<AgentGroupEntity, Long> {

    List<AgentGroupEntity> findAllByOrderByName();

    @Query("SELECT g.id FROM AgentGroupEntity g JOIN g.agentIds member WHERE member = :agentId")
    List<Long> findIdsOfAgent(Long agentId);
}
