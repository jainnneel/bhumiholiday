package com.test.coupen.service.cleartrip;

import com.test.coupen.service.NewApiClient;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.context.PropertyPlaceholderAutoConfiguration;
import org.springframework.boot.convert.ApplicationConversionService;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The application's Spring context test is commented out, so nothing else proves these
 * beans actually construct. Cheap insurance: the defaults in application.properties must
 * resolve, and swapping in a browser-warming provider must not require touching
 * {@link NewApiClient}.
 */
class CleartripSessionWiringTest {

    private static final String API_URL =
            "cleartrip.new.flight.api.url=https://www.cleartrip.com/flight/search/v2";

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            // Mirrors SpringApplication.postProcessApplicationContext: @Value conversion
            // goes through the bean factory's ConversionService, and without it the
            // ISO-8601 `cleartrip.session.ttl` cannot be bound to a Duration — the
            // harness would fail on something that works in the real application.
            .withInitializer(context -> context.getBeanFactory()
                    .setConversionService(ApplicationConversionService.getSharedInstance()))
            .withConfiguration(AutoConfigurations.of(PropertyPlaceholderAutoConfiguration.class))
            .withUserConfiguration(CleartripBeans.class);

    @Test
    void wiresUpOnTheDefaultsShippedInApplicationProperties() {
        runner.withPropertyValues(
                        "cleartrip.new.flight.api.url=https://www.cleartrip.com/flight/search/v2")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context).hasSingleBean(NewApiClient.class);
                    assertThat(context).hasSingleBean(CleartripSessionProvider.class);
                    assertThat(context.getBean(CleartripSessionProvider.class))
                            .isInstanceOf(SeedCookieSessionProvider.class);
                });
    }

    @Test
    void toleratesTheSeedCookieEnvironmentVariableBeingUnset() {
        // application.properties ships `${CLEARTRIP_SESSION_SEED_COOKIE:}` — an unset
        // env var must start an empty session, not fail the context.
        runner.withPropertyValues(
                        "cleartrip.new.flight.api.url=https://www.cleartrip.com/flight/search/v2",
                        "cleartrip.session.seed-cookie=${CLEARTRIP_SESSION_SEED_COOKIE:}",
                        "cleartrip.session.ttl=PT10M")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context.getBean(CleartripSessionProvider.class).current().size())
                            .isZero();
                });
    }

    @Test
    void theMinterPropertySelectsExactlyOneProvider() {
        // Default / explicit seed: no browser is ever launched.
        runner.withPropertyValues(API_URL, "cleartrip.session.minter=seed")
                .run(context -> {
                    assertThat(context).hasSingleBean(CleartripSessionProvider.class);
                    assertThat(context).hasSingleBean(SeedCookieSessionProvider.class);
                    assertThat(context).doesNotHaveBean(PlaywrightSessionProvider.class);
                });

        // playwright: the provider is built, but Chromium is launched lazily on the first
        // mint — constructing the bean must not start a browser at application startup.
        runner.withPropertyValues(API_URL, "cleartrip.session.minter=playwright")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context).hasSingleBean(CleartripSessionProvider.class);
                    assertThat(context).hasSingleBean(PlaywrightSessionProvider.class);
                    assertThat(context).doesNotHaveBean(SeedCookieSessionProvider.class);
                });
    }

    @Test
    void failsFastOnAMisconfiguredEndpoint() {
        runner.withPropertyValues("cleartrip.new.flight.api.url=not-a-url")
                .run(context -> assertThat(context).hasFailed());
    }

    @Test
    void aBrowserWarmingProviderCanBeDroppedInWithoutTouchingTheClient() {
        runner.withPropertyValues(
                        "cleartrip.new.flight.api.url=https://www.cleartrip.com/flight/search/v2")
                .withUserConfiguration(CustomProviderConfig.class)
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context.getBean(NewApiClient.class)).isNotNull();
                    assertThat(context.getBeanProvider(CleartripSessionProvider.class)
                            .getObject()).isInstanceOf(FakeWarmedProvider.class);
                });
    }

    @Configuration(proxyBeanMethods = false)
    @Import({SeedCookieSessionProvider.class, PlaywrightSessionProvider.class, NewApiClient.class})
    static class CleartripBeans {
    }

    @Configuration(proxyBeanMethods = false)
    @Import(FakeWarmedProvider.class)
    static class CustomProviderConfig {
    }

    /** Stand-in for a Playwright-backed provider. */
    @Primary
    static class FakeWarmedProvider implements CleartripSessionProvider {

        private final AtomicReference<CleartripSession> session =
                new AtomicReference<>(new CleartripSession());

        @Override
        public CleartripSession current() {
            return session.get();
        }

        @Override
        public boolean invalidate(CleartripSession stale) {
            return session.compareAndSet(stale, new CleartripSession());
        }
    }
}
