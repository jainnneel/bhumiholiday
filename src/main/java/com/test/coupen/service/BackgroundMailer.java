package com.test.coupen.service;

import jakarta.annotation.PreDestroy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Sends emails about something that is already saved. Runs on its own threads: a slow or broken mail
 * server must not keep anyone waiting or undo the saved work.
 */
@Component
public class BackgroundMailer {

    /** @param html may be null for a plain text email */
    public record Mail(String[] to, String subject, String text, String html) {
    }

    /** A few at once: someone waiting for a sign-in code should not wait for our other emails too. */
    private static final int SENDERS = 3;
    private static final Logger log = LoggerFactory.getLogger(BackgroundMailer.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String from;
    private final ExecutorService worker =
            new ThreadPoolExecutor(SENDERS, SENDERS, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>(200),
                    task -> new Thread(task, "background-mail"));

    public BackgroundMailer(ObjectProvider<JavaMailSender> mailSender, @Value("${spring.mail.username:}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    /**
     * Returns at once. Does nothing without a recipient.
     *
     * @param about what the email is about, for the log if it fails. Never a name, number or address.
     */
    public void send(String about, Mail mail) {
        if (mail.to().length == 0) {
            return;
        }
        try {
            worker.execute(() -> sendNow(about, mail));
        } catch (RejectedExecutionException e) {
            log.error("Email not sent, too many are waiting | about={}", about);
        }
    }

    void sendNow(String about, Mail mail) {
        try {
            JavaMailSender sender = mailSender.getIfAvailable();
            if (sender == null) {
                log.error("Email not sent, email is not set up | about={}", about);
                return;
            }
            sender.send(message(sender, mail));
        } catch (Exception e) {
            // Not the exception's own text: mail servers repeat the recipient's address in it.
            log.error("Email not sent | about={} reason={}", about, e.getClass().getSimpleName());
        }
    }

    private MimeMessage message(JavaMailSender sender, Mail mail) throws MessagingException {
        MimeMessage message = sender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, mail.html() != null, "UTF-8");
        helper.setFrom(from);
        helper.setTo(mail.to());
        helper.setSubject(oneLine(mail.subject()));
        if (mail.html() == null) {
            helper.setText(mail.text());
        } else {
            helper.setText(mail.text(), mail.html());
        }
        return message;
    }

    /** A line break in something a visitor typed could otherwise add mail headers or fake lines. */
    public static String oneLine(String text) {
        return text.replaceAll("[\\r\\n]+", " ");
    }

    /** "a@x.com, b@x.com" from the server settings. */
    public static String[] addresses(String setting) {
        return Arrays.stream(setting.split(",")).map(String::trim)
                .filter(email -> !email.isEmpty()).toArray(String[]::new);
    }

    @PreDestroy
    void stop() throws InterruptedException {
        worker.shutdown();
        worker.awaitTermination(20, TimeUnit.SECONDS);
    }
}
