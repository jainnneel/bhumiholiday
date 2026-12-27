package com.test.coupen.agency.model;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AgentEnquiryRepository extends JpaRepository<AgentEnquiryEntity, Long> {

    /** How often a coupon counts towards its limits: reserved and used bookings together. */
    interface CouponUse {
        Long getCouponId();

        long getTotal();

        long getByAgent();
    }

    interface AgentTotal {
        Long getAgentId();

        long getIssued();

        BigDecimal getIssuedDiscount();

        BigDecimal getReservedDiscount();

        BigDecimal getProfit();

        long getWithCost();
    }

    Optional<AgentEnquiryEntity> findByRequestIdAndAgentId(String requestId, Long agentId);

    Page<AgentEnquiryEntity> findByAgentIdOrderByIdDesc(Long agentId, Pageable page);

    Page<AgentEnquiryEntity> findAllByOrderByIdDesc(Pageable page);

    /** @param status the name of an {@link EnquiryStatus} */
    Page<AgentEnquiryEntity> findByStatusOrderByIdDesc(String status, Pageable page);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM AgentEnquiryEntity e WHERE e.id = :id")
    Optional<AgentEnquiryEntity> findForChange(Long id);

    /** Closes requests nobody answered in time and frees their coupons. Run before anything counts or lists. */
    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("UPDATE AgentEnquiryEntity e SET e.status = 'EXPIRED', "
            + "e.couponState = CASE WHEN e.couponState = 'RESERVED' THEN 'RELEASED' ELSE e.couponState END "
            + "WHERE e.status = 'SENT' AND e.expiresAt <= :now")
    int expire(Instant now);

    @Query("SELECT e.couponId AS couponId, COUNT(e) AS total, "
            + "SUM(CASE WHEN e.agentId = :agentId THEN 1 ELSE 0 END) AS byAgent FROM AgentEnquiryEntity e "
            + "WHERE e.couponId IN :couponIds AND e.couponState IN ('RESERVED', 'USED') GROUP BY e.couponId")
    List<CouponUse> countUses(Collection<Long> couponIds, Long agentId);

    @Query("SELECT e.agentId AS agentId, "
            + "SUM(CASE WHEN e.status = 'ISSUED' THEN 1 ELSE 0 END) AS issued, "
            + "SUM(CASE WHEN e.status = 'ISSUED' THEN e.discount ELSE 0 END) AS issuedDiscount, "
            + "SUM(CASE WHEN e.couponState = 'RESERVED' THEN e.discount ELSE 0 END) AS reservedDiscount, "
            + "SUM(CASE WHEN e.status = 'ISSUED' AND e.cost IS NOT NULL THEN e.finalPrice - e.cost ELSE 0 END) AS profit, "
            + "SUM(CASE WHEN e.status = 'ISSUED' AND e.cost IS NOT NULL THEN 1 ELSE 0 END) AS withCost "
            + "FROM AgentEnquiryEntity e GROUP BY e.agentId")
    List<AgentTotal> totals();
}
