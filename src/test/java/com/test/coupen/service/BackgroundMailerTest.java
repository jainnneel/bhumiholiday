package com.test.coupen.service;

import com.test.coupen.service.BackgroundMailer.Mail;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class BackgroundMailerTest {

    private static final Mail MAIL = new Mail(new String[]{"owner@example.com"}, "Hello\r\nBcc: evil@example.com", "Text", null);

    @Mock
    private ObjectProvider<JavaMailSender> provider;

    @Mock
    private JavaMailSender sender;

    private BackgroundMailer mailer;

    @BeforeEach
    void setUp() {
        lenient().when(provider.getIfAvailable()).thenReturn(sender);
        lenient().when(sender.createMimeMessage()).thenAnswer(call -> new MimeMessage((Session) null));
        mailer = new BackgroundMailer(provider, "site@example.com");
    }

    @Test
    @DisplayName("a line break in the subject cannot add a mail header")
    void send_keepsTheSubjectOnOneLine() throws Exception {
        mailer.send("test", MAIL);

        ArgumentCaptor<MimeMessage> sent = ArgumentCaptor.forClass(MimeMessage.class);
        verify(sender, timeout(3000)).send(sent.capture());
        assertEquals("Hello Bcc: evil@example.com", sent.getValue().getSubject());
        assertEquals(1, sent.getValue().getAllRecipients().length);
    }

    @Test
    void sendNow_brokenMailServer_doesNotThrow() {
        doThrow(new MailSendException("down")).when(sender).send(any(MimeMessage.class));

        assertDoesNotThrow(() -> mailer.sendNow("test", MAIL));
    }

    @Test
    void send_withoutRecipients_doesNothing() {
        mailer.send("test", new Mail(BackgroundMailer.addresses(" , "), "s", "t", null));

        verifyNoInteractions(provider, sender);
    }

    @Test
    void addresses_readsTheServerSetting() {
        assertArrayEquals(new String[]{"a@x.com", "b@x.com"}, BackgroundMailer.addresses(" a@x.com ,b@x.com,"));
    }
}
