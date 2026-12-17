package com.test.coupen.service.giftvoucher;

import jakarta.annotation.PreDestroy;
import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.openqa.selenium.By;
import org.openqa.selenium.TimeoutException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.FluentWait;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;

/**
 * ChromeDriver alternative to {@link WoohooBrowserBalanceProvider}
 * ({@code woohoo.browser.driver=selenium}). Same rules: drives the page's own form, never builds
 * requests or tokens, does nothing to disguise automation, and stops the batch when a CAPTCHA
 * challenge needs a person. Selenium cannot observe network responses, so the balance is read from
 * the "Available Balance" text the page renders. Calls are synchronised: one WebDriver, one voucher
 * at a time.
 */
@Slf4j
@Component
@ConditionalOnExpression("'${woohoo.mock.enabled:false}' == 'false' and '${woohoo.browser.driver:playwright}' == 'selenium'")
public class WoohooSeleniumBalanceProvider implements GiftVoucherBalanceProvider {

    private static final Pattern BALANCE = Pattern.compile(
            "Available Balance:?\\s*(?:\\u20B9|Rs\\.?)?\\s*([\\d,]+(?:\\.\\d+)?)", Pattern.CASE_INSENSITIVE);
    private static final String CHALLENGE_FRAME = "iframe[src*='recaptcha'][src*='bframe']";
    private static final String UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final String LOWER = "abcdefghijklmnopqrstuvwxyz";

    private final WoohooConfiguration config;
    private WebDriver driver;

    public WoohooSeleniumBalanceProvider(WoohooConfiguration config) {
        this.config = config;
    }

    @Override
    public synchronized BalanceLookup checkBalance(String number, String pin) {
        WoohooConfiguration.Browser b = config.getBrowser();
        WebDriver d = driver();
        d.get(config.getBaseUrl() + b.getBalancePath());
        WebDriverWait ready = new WebDriverWait(d, Duration.ofMillis(b.getTimeoutMs()));

        WebElement numberField = ready.until(x -> inputForLabel(x, b.getNumberLabelPattern()));
        WebElement pinField = ready.until(x -> inputForLabel(x, b.getPinLabelPattern()));
        numberField.clear();
        numberField.sendKeys(number);
        pinField.clear();
        pinField.sendKeys(pin);

        boolean assisted = b.isAssistedCaptcha() && !b.isHeadless();
        if (!assisted && challengeVisible(d)) {
            throw new ProviderBlockedException(
                    "Woohoo is showing a CAPTCHA challenge that needs a person; stopping the batch");
        }
        String lowerName = b.getSubmitButtonName().toLowerCase(Locale.ROOT);
        d.findElement(By.xpath("//button[contains(translate(normalize-space(.),'" + UPPER + "','" + LOWER
                + "'),'" + lowerName + "')]")).click();

        long waitMs = assisted ? b.getCaptchaWaitMs() : b.getTimeoutMs();
        try {
            BigDecimal balance = new FluentWait<>(d)
                    .withTimeout(Duration.ofMillis(waitMs))
                    .pollingEvery(Duration.ofMillis(500))
                    .ignoring(RuntimeException.class)
                    .until(x -> parseBalance(x.findElement(By.tagName("body")).getText()));
            return BalanceLookup.success(balance);
        } catch (TimeoutException e) {
            if (challengeVisible(d)) {
                throw new ProviderBlockedException(assisted
                        ? "CAPTCHA was not solved in time; stopping the batch"
                        : "Woohoo is showing a CAPTCHA challenge that needs a person; stopping the batch");
            }
            return BalanceLookup.failed("No balance was shown by Woohoo in time");
        }
    }

    /** Extracts the amount from the page text, or null when no balance is rendered. */
    static BigDecimal parseBalance(String pageText) {
        if (pageText == null) {
            return null;
        }
        Matcher m = BALANCE.matcher(pageText);
        return m.find() ? new BigDecimal(m.group(1).replace(",", "")) : null;
    }

    /** Finds the input a label points at: via {@code for}, nested, or the next input after it. */
    private WebElement inputForLabel(WebDriver d, String labelRegex) {
        Pattern p = Pattern.compile(labelRegex, Pattern.CASE_INSENSITIVE);
        List<WebElement> labels = d.findElements(By.tagName("label"));
        for (WebElement label : labels) {
            if (!p.matcher(label.getText()).find()) {
                continue;
            }
            String id = label.getDomAttribute("for");
            if (id != null && !id.isBlank()) {
                List<WebElement> byId = d.findElements(By.id(id));
                if (!byId.isEmpty()) {
                    return byId.get(0);
                }
            }
            List<WebElement> nested = label.findElements(By.tagName("input"));
            if (!nested.isEmpty()) {
                return nested.get(0);
            }
            List<WebElement> following = label.findElements(By.xpath("following::input[1]"));
            if (!following.isEmpty()) {
                return following.get(0);
            }
        }
        return null;
    }

    private boolean challengeVisible(WebDriver d) {
        return d.findElements(By.cssSelector(CHALLENGE_FRAME)).stream().anyMatch(WebElement::isDisplayed);
    }

    private WebDriver driver() {
        if (driver == null) {
            WoohooConfiguration.Browser b = config.getBrowser();
            ChromeOptions options = new ChromeOptions();
            options.addArguments("--user-data-dir=" + Path.of(b.getUserDataDir() + "-selenium").toAbsolutePath());
            if (b.isHeadless()) {
                options.addArguments("--headless=new");
            }
            driver = new ChromeDriver(options);
            driver.manage().timeouts().pageLoadTimeout(Duration.ofMillis(b.getTimeoutMs()));
            log.info("Woohoo ChromeDriver started (headless={})", b.isHeadless());
        }
        return driver;
    }

    @PreDestroy
    synchronized void shutdown() {
        if (driver != null) {
            try {
                driver.quit();
            } catch (RuntimeException e) {
                log.warn("ChromeDriver did not close cleanly", e);
            }
        }
    }
}
