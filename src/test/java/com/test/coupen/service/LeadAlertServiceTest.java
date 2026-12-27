package com.test.coupen.service;

import com.test.coupen.dto.LeadView;
import com.test.coupen.entity.LeadSource;
import com.test.coupen.entity.LeadStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class LeadAlertServiceTest {

    @Mock
    private BackgroundMailer mailer;

    static LeadView lead(String name, String phone, String details) {
        return new LeadView(234L, "ENQ-10234", LeadSource.HOMEPAGE, null, LeadStatus.NEW, true, "Ahmedabad", "Vietnam",
                "2027-03", new BigDecimal("185000"), null, 4, true, name, phone, null, details, "Within 30 minutes",
                "You can contact me.", Instant.parse("2026-12-26T10:00:00Z"), Instant.parse("2026-12-26T10:00:00Z"), null, null,
                Instant.parse("2026-12-26T10:30:00Z"), "ENQ-10003");
    }

    @Test
    void send_emailsEveryRecipientWithTheTripAndALink() {
        new LeadAlertService(mailer, "owner@example.com, desk@example.com", "https://www.bhumiholidays.in")
                .send(lead("Asha\r\nWhatsApp: fake", "919876543210", null));

        ArgumentCaptor<BackgroundMailer.Mail> sent = ArgumentCaptor.forClass(BackgroundMailer.Mail.class);
        verify(mailer).send(eq("lead ENQ-10234"), sent.capture());
        assertArrayEquals(new String[]{"owner@example.com", "desk@example.com"}, sent.getValue().to());
        assertEquals("New lead ENQ-10234: Ahmedabad to Vietnam", sent.getValue().subject());
        String text = sent.getValue().text();
        assertTrue(text.contains("https://wa.me/919876543210"));
        assertTrue(text.contains("/login?next=/admin/leads"));
        assertFalse(text.contains("\nWhatsApp: fake"));
        assertTrue(text.contains("\nTravel month: March 2027\nHas a quote: Yes"), text);
        assertTrue(text.contains("\nForm: Homepage\nWe promised to reply by: 26 Dec 2026, 4:00 pm\nSame number as: ENQ-10003\n"), text);
    }
}
