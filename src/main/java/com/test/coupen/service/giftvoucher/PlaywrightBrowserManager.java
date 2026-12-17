package com.test.coupen.service.giftvoucher;

import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Playwright;
import jakarta.annotation.PreDestroy;
import java.nio.file.Path;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Function;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;

/**
 * Owns the one Playwright instance and its persistent Chromium context.
 *
 * <p>Playwright for Java is not thread-safe, so every browser interaction is funnelled through
 * a single dedicated thread; that also keeps request pacing conservative. The context is
 * persistent because Woohoo requires a signed-in session: the profile directory keeps the
 * session a human established, so no credentials or cookies live in code or config. Each
 * voucher gets its own short-lived page, closed afterwards.</p>
 */
@Slf4j
@Component
@ConditionalOnExpression("'${woohoo.mock.enabled:false}' == 'false' and '${woohoo.browser.driver:playwright}' == 'playwright'")
public class PlaywrightBrowserManager {

    private final WoohooConfiguration config;
    private final ExecutorService browserThread = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "woohoo-browser");
        t.setDaemon(true);
        return t;
    });
    private Playwright playwright;
    private BrowserContext context;

    public PlaywrightBrowserManager(WoohooConfiguration config) {
        this.config = config;
    }

    /** Runs {@code task} on the browser thread with the shared context; bounded by the configured timeout. */
    public <T> T execute(Function<BrowserContext, T> task) {
        long budgetMs = config.getBrowser().getTimeoutMs() * 4 + config.getBrowser().getLoginWaitMs()
                + config.getBrowser().getCaptchaWaitMs();
        Future<T> future = browserThread.submit(() -> task.apply(contextOrStart()));
        try {
            return future.get(budgetMs, TimeUnit.MILLISECONDS);
        } catch (ExecutionException e) {
            if (e.getCause() instanceof RuntimeException re) {
                throw re;
            }
            throw new IllegalStateException("Browser task failed", e.getCause());
        } catch (TimeoutException e) {
            future.cancel(true);
            throw new IllegalStateException("Browser task timed out");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while waiting for browser");
        }
    }

    private BrowserContext contextOrStart() {
        if (context == null) {
            WoohooConfiguration.Browser b = config.getBrowser();
            playwright = Playwright.create();
            context = playwright.chromium().launchPersistentContext(
                    Path.of(b.getUserDataDir()),
                    new BrowserType.LaunchPersistentContextOptions().setHeadless(b.isHeadless()));
            context.setDefaultTimeout(b.getTimeoutMs());
            log.info("Woohoo browser started (headless={})", b.isHeadless());
        }
        return context;
    }

    @PreDestroy
    void shutdown() {
        try {
            browserThread.submit(() -> {
                if (context != null) {
                    context.close();
                }
                if (playwright != null) {
                    playwright.close();
                }
            }).get(10, TimeUnit.SECONDS);
        } catch (Exception e) {
            log.warn("Woohoo browser did not close cleanly", e);
        } finally {
            browserThread.shutdownNow();
        }
    }
}
