package com.test.coupen.agency.model;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AgentCouponRepository extends JpaRepository<AgentCouponEntity, Long> {

    boolean existsByCode(String code);

    List<AgentCouponEntity> findAllByOrderByIdDesc();

    /** Coupons this agent can use on this day, alone or through a group. Limits are not looked at. */
    @Query("SELECT c FROM AgentCouponEntity c WHERE c.active = true AND c.startDate <= :day AND c.endDate >= :day "
            + "AND (c.agentId = :agentId OR c.groupId IN "
            + "(SELECT g.id FROM AgentGroupEntity g JOIN g.agentIds member WHERE member = :agentId)) ORDER BY c.endDate, c.id")
    List<AgentCouponEntity> findUsable(Long agentId, LocalDate day);

    /**
     * Held until the transaction ends. Everyone who wants to reserve this coupon waits here, so two
     * requests at the same moment cannot both take the last use.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM AgentCouponEntity c WHERE c.id = :id")
    Optional<AgentCouponEntity> findForReserving(Long id);
}
