package com.test.coupen.repository;

import com.test.coupen.entity.LeadEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface LeadRepository extends JpaRepository<LeadEntity, Long>, JpaSpecificationExecutor<LeadEntity> {

    Optional<LeadEntity> findByRequestId(String requestId);

    long countByPhoneAndCreatedAtAfter(String phone, Instant since);

    /** Leads that became a booking stay. */
    @Modifying
    @Transactional
    @Query("DELETE FROM LeadEntity l WHERE l.status <> 'BOOKED' AND l.createdAt < :before")
    int deleteWithoutBookingBefore(Instant before);
}
