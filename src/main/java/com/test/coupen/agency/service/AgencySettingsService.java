package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AgencySettingsDto;
import com.test.coupen.agency.model.AgencySettingsEntity;
import com.test.coupen.agency.model.AgencySettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class AgencySettingsService {

    /** The owner's limits of December 2026. Used until an admin saves others. */
    private static final AgencySettingsDto DEFAULTS =
            new AgencySettingsDto(new BigDecimal("5"), new BigDecimal("5"), new BigDecimal("10"), null, 30, 24);

    private final AgencySettingsRepository repository;

    public AgencySettingsDto get() {
        return repository.findById(AgencySettingsEntity.ONLY_ID)
                .map(row -> new AgencySettingsDto(row.getMaxFlightPercent(), row.getMaxHotelPercent(),
                        row.getMaxPackagePercent(), row.getMinProfit(), row.getFareMinutes(), row.getEnquiryHours()))
                .orElse(DEFAULTS);
    }

    public AgencySettingsDto save(AgencySettingsDto settings) {
        AgencySettingsEntity row = new AgencySettingsEntity();
        row.setMaxFlightPercent(settings.maxFlightPercent());
        row.setMaxHotelPercent(settings.maxHotelPercent());
        row.setMaxPackagePercent(settings.maxPackagePercent());
        row.setMinProfit(settings.minProfit());
        row.setFareMinutes(settings.fareMinutes());
        row.setEnquiryHours(settings.enquiryHours());
        repository.save(row);
        return get();
    }
}
