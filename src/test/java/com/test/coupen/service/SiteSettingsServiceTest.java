package com.test.coupen.service;

import com.test.coupen.dto.SiteSettingsDto;
import com.test.coupen.entity.SiteSettingsEntity;
import com.test.coupen.repository.SiteSettingsRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SiteSettingsServiceTest {

    @Mock
    private SiteSettingsRepository repository;

    @InjectMocks
    private SiteSettingsService service;

    @Test
    void get_beforeAnythingWasSaved_trainsAreOff() {
        when(repository.findById(SiteSettingsEntity.ONLY_ID)).thenReturn(Optional.empty());

        assertEquals(30, service.get().replyMinutes());
        assertFalse(service.get().trainsEnabled());
    }

    @Test
    void save_sortsHolidaysAndDropsRepeats() {
        AtomicReference<SiteSettingsEntity> row = new AtomicReference<>();
        when(repository.save(any())).thenAnswer(call -> {
            row.set(call.getArgument(0));
            return row.get();
        });
        when(repository.findById(SiteSettingsEntity.ONLY_ID)).thenAnswer(call -> Optional.ofNullable(row.get()));
        LocalDate uttarayan = LocalDate.of(2027, 1, 14);
        LocalDate republicDay = LocalDate.of(2027, 1, 26);

        SiteSettingsDto saved = service.save(new SiteSettingsDto(45, List.of(republicDay, uttarayan, republicDay), true));

        assertEquals(new SiteSettingsDto(45, List.of(uttarayan, republicDay), true), saved);
        assertEquals("2027-01-14,2027-01-26", row.get().getHolidays());
    }
}
