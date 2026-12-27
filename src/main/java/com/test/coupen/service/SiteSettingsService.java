package com.test.coupen.service;

import com.test.coupen.dto.SiteSettingsDto;
import com.test.coupen.entity.SiteSettingsEntity;
import com.test.coupen.repository.SiteSettingsRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SiteSettingsService {

    /** Used until an admin saves settings for the first time. */
    private static final SiteSettingsDto DEFAULTS = new SiteSettingsDto(30, List.of(), false);

    private final SiteSettingsRepository repository;

    public SiteSettingsService(SiteSettingsRepository repository) {
        this.repository = repository;
    }

    public SiteSettingsDto get() {
        return repository.findById(SiteSettingsEntity.ONLY_ID)
                .map(saved -> new SiteSettingsDto(
                        saved.getReplyMinutes(), readDays(saved.getHolidays()), saved.isTrainsEnabled()))
                .orElse(DEFAULTS);
    }

    public SiteSettingsDto save(SiteSettingsDto settings) {
        SiteSettingsEntity row = new SiteSettingsEntity();
        row.setReplyMinutes(settings.replyMinutes());
        row.setHolidays(settings.holidays().stream().distinct().sorted()
                .map(LocalDate::toString).collect(Collectors.joining(",")));
        row.setTrainsEnabled(settings.trainsEnabled());
        repository.save(row);
        return get();
    }

    private static List<LocalDate> readDays(String saved) {
        if (saved == null || saved.isBlank()) {
            return List.of();
        }
        return Arrays.stream(saved.split(",")).map(LocalDate::parse).toList();
    }
}
