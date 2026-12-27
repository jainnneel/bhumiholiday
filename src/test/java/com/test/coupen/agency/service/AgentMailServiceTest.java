package com.test.coupen.agency.service;

import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.service.BackgroundMailer;
import com.test.coupen.service.BackgroundMailer.Mail;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AgentMailServiceTest {

    @Mock
    private BackgroundMailer mailer;

    private static AgentEntity agent() {
        AgentEntity agent = new AgentEntity();
        agent.setId(12L);
        agent.setAgencyName("Shree <b>Travels</b>");
        agent.setContactPerson("Meena");
        agent.setEmail("agent@example.com");
        agent.setMobile("919876543210");
        agent.setCity("Surat");
        agent.setPan("ABCDE1234F");
        return agent;
    }

    @Test
    @DisplayName("three buttons that open the admin page, and never the full PAN")
    void newApplication() {
        new AgentMailService(mailer, "owner@example.com", "https://www.bhumiholidays.in").newApplication(agent());

        ArgumentCaptor<Mail> sent = ArgumentCaptor.forClass(Mail.class);
        verify(mailer).send(eq("agent application 12"), sent.capture());
        Mail mail = sent.getValue();
        assertArrayEquals(new String[]{"owner@example.com"}, mail.to());
        for (String action : new String[]{"approve", "reject", "block"}) {
            assertTrue(mail.html().contains("/login?next=%2Fadmin%2Fagents%2F12%3Faction%3D" + action), action);
        }
        assertTrue(mail.html().contains("Shree &lt;b&gt;Travels"));
        assertTrue(mail.html().contains("******234F") && mail.text().contains("******234F"));
        assertFalse((mail.html() + mail.text() + mail.subject()).contains("ABCDE1234F"));
    }

    @Test
    void decided_goesToTheApplicant() {
        new AgentMailService(mailer, "", "https://www.bhumiholidays.in").decided(agent(), true);

        ArgumentCaptor<Mail> sent = ArgumentCaptor.forClass(Mail.class);
        verify(mailer).send(eq("agent decision 12"), sent.capture());
        assertArrayEquals(new String[]{"agent@example.com"}, sent.getValue().to());
        assertTrue(sent.getValue().text().contains("/login?next=/agent"));
    }
}
