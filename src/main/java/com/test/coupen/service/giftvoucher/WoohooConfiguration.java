package com.test.coupen.service.giftvoucher;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/** Binds {@code woohoo.*}. Defaults are development values, not confirmed provider limits. */
@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "woohoo")
public class WoohooConfiguration {

    private String baseUrl = "https://yatra.woohoo.in";
    /** Hard cap on rows per upload. */
    private int maxVouchersPerBatch = 200;
    private long maxFileBytes = 1_000_000;
    private long jobRetentionMinutes = 30;

    private Browser browser = new Browser();
    private Validation validation = new Validation();
    private Mock mock = new Mock();

    @Getter
    @Setter
    public static class Browser {
        /** Browser automation library: {@code playwright} (default) or {@code selenium} (ChromeDriver). */
        private String driver = "playwright";
        private boolean headless = true;
        private long timeoutMs = 30_000;
        /** Parallel workers in the service. Browser calls are serialised regardless (Playwright is not thread-safe). */
        private int maxConcurrentRequests = 1;
        /** Persistent Chromium profile holding the signed-in session. Git-ignored; never commit. */
        private String userDataDir = ".woohoo-profile";
        private String balancePath = "/en-in/CheckBalance";
        /** When headed, how long to wait for a human to complete sign-in (OTP) before giving up. */
        private long loginWaitMs = 180_000;
        /** Needs headless=false: a person solves the page's CAPTCHA in the visible window, per voucher. */
        private boolean assistedCaptcha = false;
        /** How long to wait for the person to solve the CAPTCHA before stopping the batch. */
        private long captchaWaitMs = 120_000;
        private String numberLabelPattern = "(gift card|voucher|card) number|reference id";
        private String pinLabelPattern = "\\bpin\\b";
        private String submitButtonName = "Check Balance";
        private String validationUrlFragment = "/fields/validation";
        private String balanceUrlFragment = "/balance";
    }

    @Getter
    @Setter
    public static class Validation {
        /** Wait for the page's own validation call after entering the number, and honour its verdict. */
        private boolean enabled = false;
    }

    @Getter
    @Setter
    public static class Mock {
        private boolean enabled = false;
    }
}
