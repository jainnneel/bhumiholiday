package com.test.coupen.service;

import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.repository.LeadRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class OldDataCleanerTest {

    @Mock
    private LeadRepository leadRepository;

    @Mock
    private AgentRepository agentRepository;

    @InjectMocks
    private OldDataCleaner cleaner;

    @Test
    @DisplayName("deletes what is older than 12 months, the time the privacy policy names")
    void deleteOldData_usesTwelveMonths() {
        cleaner.deleteOldData();

        ArgumentCaptor<Instant> before = ArgumentCaptor.forClass(Instant.class);
        verify(leadRepository).deleteWithoutBookingBefore(before.capture());
        verify(agentRepository).deleteNotApprovedBefore(before.getValue());
        Instant expected = ZonedDateTime.now(ZoneId.of("Asia/Kolkata")).minusMonths(12).toInstant();
        assertTrue(Duration.between(before.getValue(), expected).abs().toMinutes() < 1, before.getValue().toString());
        assertEquals(12, OldDataCleaner.KEEP_MONTHS);
    }
}
