package com.test.coupen.service.cleartrip;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SeedCookieSessionProviderTest {

    private static final String API = "https://www.cleartrip.com/flight/search/v2";
    private static final String SEED = "ak_bmsc=ABC; _abck=DEF~-1~xyz~-1";

    private SeedCookieSessionProvider provider(String seed, Duration ttl) {
        return new SeedCookieSessionProvider(seed, API, ttl);
    }

    @Test
    void reusesOneSessionAcrossCallsSoRequestsLookLikeOneBrowser() {
        SeedCookieSessionProvider provider = provider(SEED, Duration.ofMinutes(10));

        assertThat(provider.current()).isSameAs(provider.current());
    }

    @Test
    void seedsTheSessionFromTheConfiguredCookieHeader() {
        CleartripSession session = provider(SEED, Duration.ofMinutes(10)).current();

        assertThat(session.cookieNames()).isEqualTo("_abck,ak_bmsc");
        assertThat(session.hasBotScoreCookie()).isTrue();
    }

    @Test
    void startsEmptyWhenNoSeedIsConfigured() {
        CleartripSession session = provider("", Duration.ofMinutes(10)).current();

        assertThat(session.size()).isZero();
        assertThat(session.hasBotScoreCookie()).isFalse();
    }

    @Test
    void invalidateReplacesTheBlockedSession() {
        SeedCookieSessionProvider provider = provider(SEED, Duration.ofMinutes(10));
        CleartripSession blocked = provider.current();

        assertThat(provider.invalidate(blocked)).isTrue();

        CleartripSession replacement = provider.current();
        assertThat(replacement).isNotSameAs(blocked);
        // Re-seeded, not emptied — the seed is all this implementation has.
        assertThat(replacement.cookieNames()).isEqualTo("_abck,ak_bmsc");
    }

    @Test
    void invalidateIgnoresASessionThatWasAlreadyRotated() {
        // Several concurrent searches are refused on the same dead session and all call
        // invalidate. Only the first rotation may take effect; otherwise each caller
        // throws away the replacement the previous one just built.
        SeedCookieSessionProvider provider = provider(SEED, Duration.ofMinutes(10));
        CleartripSession blocked = provider.current();

        assertThat(provider.invalidate(blocked)).isTrue();
        CleartripSession replacement = provider.current();

        assertThat(provider.invalidate(blocked)).isFalse();
        assertThat(provider.current()).isSameAs(replacement);
    }

    @Test
    void invalidateToleratesNull() {
        assertThat(provider(SEED, Duration.ofMinutes(10)).invalidate(null)).isFalse();
    }

    @Test
    void rotatesProactivelyOnceTheTtlHasPassed() throws InterruptedException {
        // A replayed session decays on its own, so it is re-seeded before it is refused.
        SeedCookieSessionProvider expiring = provider(SEED, Duration.ofMillis(1));
        CleartripSession first = expiring.current();
        Thread.sleep(10);

        assertThat(expiring.current()).isNotSameAs(first);
    }

    @Test
    void aZeroTtlDisablesProactiveRotation() throws InterruptedException {
        SeedCookieSessionProvider provider = provider(SEED, Duration.ZERO);
        CleartripSession first = provider.current();
        Thread.sleep(10);

        assertThat(provider.current()).isSameAs(first);
    }

    @Test
    void rejectsAnInvalidApiUrlAtStartupRatherThanAtFirstSearch() {
        assertThatThrownBy(() -> new SeedCookieSessionProvider(SEED, "not-a-url", Duration.ofMinutes(10)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("cleartrip.new.flight.api.url");
    }
}
