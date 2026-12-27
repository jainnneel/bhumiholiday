package com.test.coupen.agency.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface AgentPriceChangeRepository extends JpaRepository<AgentPriceChangeEntity, Long> {

    List<AgentPriceChangeEntity> findByEnquiryIdInOrderById(Collection<Long> enquiryIds);
}
