package com.test.coupen.service;

import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.repository.LeadRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/**
 * Keeps the promise in the privacy policy: enquiries that did not become a booking, and agent
 * applications we did not approve, are deleted after 12 months. Change both together
 * (PrivacyPage.jsx, "How long we keep it").
 */
@Component
@EnableScheduling
@RequiredArgsConstructor
public class OldDataCleaner {

    static final int KEEP_MONTHS = 12;
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Logger log = LoggerFactory.getLogger(OldDataCleaner.class);

    private final LeadRepository leadRepository;
    private final AgentRepository agentRepository;

    /** Every night at 3:30 in India. A night the server is down is made up for the next night. */
    @Scheduled(cron = "${app.old-data.cron:0 30 3 * * *}", zone = "Asia/Kolkata")
    public void deleteOldData() {
        deleteOlderThan(ZonedDateTime.now(INDIA).minusMonths(KEEP_MONTHS).toInstant());
    }

    void deleteOlderThan(Instant before) {
        int leads = leadRepository.deleteWithoutBookingBefore(before);
        int applications = agentRepository.deleteNotApprovedBefore(before);
        log.info("Old data deleted | leads={} agentApplications={} before={}", leads, applications, before);
    }
}
