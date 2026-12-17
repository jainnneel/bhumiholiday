package com.test.coupen.service.cleartrip;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The client hints must be derived from whatever user-agent actually minted the session.
 * Hardcoding them is how they drift apart, and a UA claiming one Chrome version next to a
 * sec-ch-ua claiming another is a free signal to bot detection.
 */
class CleartripBrowserProfileTest {

    private static final String CHROME_141_LINUX =
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
                    + "Chrome/141.0.0.0 Safari/537.36";

    @Test
    void derivesClientHintsFromTheMintingUserAgent() {
        assertThat(CleartripBrowserProfile.chromeMajor(CHROME_141_LINUX)).isEqualTo("141");
        assertThat(CleartripBrowserProfile.secChUa(CHROME_141_LINUX))
                .isEqualTo("\"Chromium\";v=\"141\", \"Not?A_Brand\";v=\"24\", "
                        + "\"Google Chrome\";v=\"141\"");
    }

    @Test
    void theDefaultUserAgentAgreesWithItsOwnClientHints() {
        String major = CleartripBrowserProfile.chromeMajor(
                CleartripBrowserProfile.DEFAULT_USER_AGENT);

        assertThat(CleartripBrowserProfile.DEFAULT_USER_AGENT).contains("Chrome/" + major);
        assertThat(CleartripBrowserProfile.secChUa(CleartripBrowserProfile.DEFAULT_USER_AGENT))
                .contains("\"Google Chrome\";v=\"" + major + "\"");
    }

    @Test
    void readsThePlatformOffTheUserAgent() {
        assertThat(CleartripBrowserProfile.platform(CHROME_141_LINUX)).isEqualTo("\"Linux\"");
        assertThat(CleartripBrowserProfile.platform(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/152.0.0.0"))
                .isEqualTo("\"Windows\"");
        assertThat(CleartripBrowserProfile.platform(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/152.0.0.0"))
                .isEqualTo("\"macOS\"");
        assertThat(CleartripBrowserProfile.platform(
                "Mozilla/5.0 (Linux; Android 14) Chrome/152.0.0.0"))
                .isEqualTo("\"Android\"");
    }

    @Test
    void fallsBackWithoutThrowingOnAnUnreadableUserAgent() {
        assertThat(CleartripBrowserProfile.chromeMajor(null)).isEqualTo("152");
        assertThat(CleartripBrowserProfile.chromeMajor("curl/8.4.0")).isEqualTo("152");
        assertThat(CleartripBrowserProfile.platform(null)).isEqualTo("\"Windows\"");
        assertThat(CleartripBrowserProfile.secChUa(null)).contains("152");
    }
}
