package com.test.coupen.ai.booking.store;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BookingSessionJpaRepository extends JpaRepository<BookingSessionEntity, String> {
}
