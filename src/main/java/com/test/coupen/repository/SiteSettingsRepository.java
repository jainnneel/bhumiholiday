package com.test.coupen.repository;

import com.test.coupen.entity.SiteSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SiteSettingsRepository extends JpaRepository<SiteSettingsEntity, Long> {
}
