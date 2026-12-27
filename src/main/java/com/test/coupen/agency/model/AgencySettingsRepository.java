package com.test.coupen.agency.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AgencySettingsRepository extends JpaRepository<AgencySettingsEntity, Long> {
}
