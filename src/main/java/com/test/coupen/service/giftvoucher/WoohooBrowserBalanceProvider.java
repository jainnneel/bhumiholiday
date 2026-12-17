package com.test.coupen.service.giftvoucher;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Response;
import com.microsoft.playwright.TimeoutError;
import com.microsoft.playwright.options.AriaRole;
import java.math.BigDecimal;
import java.util.List;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;

/**
 * Drives Woohoo's own check-balance page as a signed-in user would. The page itself performs the
 * validation and balance calls and generates its own reCAPTCHA token; this class never builds
 * those requests, never touches tokens or cookies, and does nothing to disguise automation.
 * If the session is missing or a CAPTCHA challenge / rate limit appears, it throws
 * {@link ProviderBlockedException} and the batch stops.
 *
 * <p>Response parsing is tolerant because the balance payload shape has only been observed in
 * the browser's network tab: no recognisable amount means FAILED, never a zero balance.</p>
 */
@Slf4j
@Component
@ConditionalOnExpression("'${woohoo.mock.enabled:false}' == 'false' and '${woohoo.browser.driver:playwright}' == 'playwright'")
public class WoohooBrowserBalanceProvider implements GiftVoucherBalanceProvider {

    private static final List<String> AMOUNT_KEYS =
            List.of("balance", "availablebalance", "cardbalance", "amount", "availableamount");

    private final PlaywrightBrowserManager browser;
    private final WoohooConfiguration config;
    private final ObjectMapper mapper = new ObjectMapper();

    public WoohooBrowserBalanceProvider(PlaywrightBrowserManager browser, WoohooConfiguration config) {
        this.browser = browser;
        this.config = config;
    }

    @Override
    public BalanceLookup checkBalance(String number, String pin) {
        return browser.execute(context -> {
            Page page = context.newPage();
            try {
                return lookup(page, number, pin);
            } finally {
                page.close();
            }
        });
    }

    private BalanceLookup lookup(Page page, String number, String pin) {
        WoohooConfiguration.Browser b = config.getBrowser();
        page.navigate(config.getBaseUrl() + b.getBalancePath());
        ensureSignedIn(page, b);

        Locator numberField = page.getByLabel(Pattern.compile(b.getNumberLabelPattern(), Pattern.CASE_INSENSITIVE));
        Locator pinField = page.getByLabel(Pattern.compile(b.getPinLabelPattern(), Pattern.CASE_INSENSITIVE));
        if (config.getValidation().isEnabled()) {
            // The page validates the number itself while it is entered; we only read its verdict.
            // The listener must wrap the fill, otherwise the response is gone before we look.
            Response validation = null;
            try {
                validation = page.waitForResponse(
                        r -> r.url().contains(b.getValidationUrlFragment()),
                        new Page.WaitForResponseOptions().setTimeout(Math.min(b.getTimeoutMs(), 5_000)),
                        () -> {
                            numberField.fill(number);
                            numberField.blur();
                        });
            } catch (RuntimeException e) {
                log.warn("No validation response observed for {}", GiftVoucherEntry.mask(number));
            }
            if (validation != null && validation.status() >= 400) {
                return BalanceLookup.invalid("Gift card number was rejected by validation");
            }
        } else {
            numberField.fill(number);
        }

        pinField.fill(pin);
        boolean assisted = b.isAssistedCaptcha() && !b.isHeadless();
        if (!assisted && challengeVisible(page)) {
            throw new ProviderBlockedException(
                    "Woohoo is showing a CAPTCHA challenge that needs a person; stopping the batch");
        }
        // In assisted mode a person solves the page's own CAPTCHA in the visible window; the page
        // sends the balance call only after that, so we simply wait longer for it.
        long waitMs = assisted ? b.getCaptchaWaitMs() : b.getTimeoutMs();
        Response response;
        try {
            response = page.waitForResponse(
                    r -> r.url().contains(b.getBalanceUrlFragment()),
                    new Page.WaitForResponseOptions().setTimeout(waitMs),
                    () -> page.getByRole(AriaRole.BUTTON,
                            new Page.GetByRoleOptions().setName(b.getSubmitButtonName())).click());
        } catch (TimeoutError e) {
            if (challengeVisible(page)) {
                throw new ProviderBlockedException(assisted
                        ? "CAPTCHA was not solved in time; stopping the batch"
                        : "Woohoo is showing a CAPTCHA challenge that needs a person; stopping the batch");
            }
            throw e;
        }

        if (challengeVisible(page) || response.status() == 429 || response.status() == 403) {
            throw new ProviderBlockedException(
                    "Woohoo requires CAPTCHA verification or is rate limiting (HTTP " + response.status()
                            + "); stopping the batch");
        }
        BalanceLookup lookup = interpret(response);
        if (lookup.status() == ResultStatus.FAILED && "Balance not found in Woohoo response".equals(lookup.message())) {
            return readBalanceFromPage(page, lookup);
        }
        return lookup;
    }

    /** Fallback: the page renders "Available Balance: ₹X" once its own balance call succeeds. */
    private BalanceLookup readBalanceFromPage(Page page, BalanceLookup fallback) {
        try {
            Locator label = page.getByText(Pattern.compile("Available Balance", Pattern.CASE_INSENSITIVE)).first();
            label.waitFor(new Locator.WaitForOptions().setTimeout(5_000));
            var m = Pattern.compile("Available Balance:?\\s*(?:\\u20B9|Rs\\.?)?\\s*([\\d,]+(?:\\.\\d+)?)",
                    Pattern.CASE_INSENSITIVE).matcher(label.innerText());
            if (m.find()) {
                return BalanceLookup.success(new BigDecimal(m.group(1).replace(",", "")));
            }
        } catch (RuntimeException e) {
            log.warn("Balance text not found on page");
        }
        return fallback;
    }

    private void ensureSignedIn(Page page, WoohooConfiguration.Browser b) {
        if (!page.url().contains("/signin")) {
            return;
        }
        if (b.isHeadless()) {
            throw new ProviderBlockedException(
                    "No signed-in Woohoo session. Run once with woohoo.browser.headless=false and sign in manually");
        }
        log.info("Waiting up to {} ms for manual Woohoo sign-in in the browser window", b.getLoginWaitMs());
        try {
            page.waitForURL(u -> !u.contains("/signin"),
                    new Page.WaitForURLOptions().setTimeout(b.getLoginWaitMs()));
        } catch (RuntimeException e) {
            throw new ProviderBlockedException("Woohoo sign-in was not completed in time");
        }
        page.navigate(config.getBaseUrl() + b.getBalancePath());
    }

    private boolean challengeVisible(Page page) {
        return page.locator("iframe[src*='recaptcha'][src*='bframe']").isVisible();
    }

    private BalanceLookup interpret(Response response) {
        String body = response.text();
        if (response.status() >= 400) {
            String reason = truncate(body);
            String lower = reason.toLowerCase();
            log.warn("Woohoo balance call returned HTTP {}: {}", response.status(), reason);
            if (lower.contains("captcha") || lower.contains("robot") || lower.contains("verification")) {
                throw new ProviderBlockedException(
                        "Woohoo rejected the request at its CAPTCHA/verification check (HTTP "
                                + response.status() + "); stopping the batch");
            }
            if (lower.contains("invalid") || lower.contains("incorrect") || lower.contains("not found")) {
                return BalanceLookup.invalid("Woohoo: " + reason);
            }
            return BalanceLookup.failed("Woohoo returned HTTP " + response.status() + ": " + reason);
        }
        try {
            BigDecimal amount = findAmount(mapper.readTree(body));
            if (amount == null) {
                return BalanceLookup.failed("Balance not found in Woohoo response");
            }
            return BalanceLookup.success(amount);
        } catch (Exception e) {
            return BalanceLookup.failed("Unreadable Woohoo response");
        }
    }

    private String truncate(String body) {
        String t = body == null ? "" : body.replaceAll("\\s+", " ").trim();
        return t.length() > 200 ? t.substring(0, 200) : t;
    }

    private BigDecimal findAmount(JsonNode node) {
        if (node == null) {
            return null;
        }
        if (node.isObject()) {
            var fields = node.fields();
            while (fields.hasNext()) {
                var f = fields.next();
                if (AMOUNT_KEYS.contains(f.getKey().toLowerCase()) && (f.getValue().isNumber()
                        || (f.getValue().isTextual() && f.getValue().asText().matches("-?\\d+(\\.\\d+)?")))) {
                    return new BigDecimal(f.getValue().asText());
                }
            }
            for (JsonNode child : node) {
                BigDecimal found = findAmount(child);
                if (found != null) {
                    return found;
                }
            }
        } else if (node.isArray()) {
            for (JsonNode child : node) {
                BigDecimal found = findAmount(child);
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }
}
