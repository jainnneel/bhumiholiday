package com.test.coupen.repository;

import com.test.coupen.entity.LoginSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface LoginSessionRepository extends JpaRepository<LoginSessionEntity, Long> {

    Optional<LoginSessionEntity> findByTokenHashAndExpiresAtAfter(String tokenHash, LocalDateTime now);
}
