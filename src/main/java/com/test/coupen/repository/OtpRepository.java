package com.test.coupen.repository;

import com.test.coupen.entity.OtpEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface OtpRepository extends JpaRepository<OtpEntity, Long> {

    /** Get the most recent unused OTP for an email */
    Optional<OtpEntity> findTopByEmailAndUsedFalseOrderByCreatedAtDesc(String email);

    /** Invalidate all previous OTPs for an email before issuing a new one */
    @Modifying
    @Transactional
    @Query("UPDATE OtpEntity o SET o.used = true WHERE o.email = :email AND o.used = false")
    void invalidateAllForEmail(String email);

    long countByEmailAndCreatedAtAfter(String email, LocalDateTime since);

    /**
     * Counts one try of this code, before it is compared. One database update, so guesses sent at
     * the same moment cannot share a try.
     *
     * @return 1 when the try is allowed, 0 when the code was used up
     */
    @Modifying
    @Transactional
    @Query("UPDATE OtpEntity o SET o.attempts = COALESCE(o.attempts, 0) + 1 "
            + "WHERE o.id = :id AND o.used = false AND COALESCE(o.attempts, 0) < :max")
    int countAttempt(Long id, int max);

    /** @return 1 for the request that used the code, 0 for any other at the same moment */
    @Modifying
    @Transactional
    @Query("UPDATE OtpEntity o SET o.used = true WHERE o.id = :id AND o.used = false")
    int markUsed(Long id);
}
