package com.test.coupen.agency.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Set;

@Repository
public interface AgentTicketRepository extends JpaRepository<AgentTicketEntity, Long> {

    /** Which of these bookings have a file, without loading the files. */
    @Query("SELECT t.enquiryId FROM AgentTicketEntity t WHERE t.enquiryId IN :enquiryIds")
    Set<Long> findEnquiryIds(Collection<Long> enquiryIds);
}
