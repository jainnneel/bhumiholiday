package com.test.coupen.service.cleartrip;

import okhttp3.Cookie;
import okhttp3.HttpUrl;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CleartripSessionTest {

    private static final HttpUrl API =
            HttpUrl.get("https://www.cleartrip.com/flight/search/v2");

    @Test
    void parsesASeedCookieHeaderFromABrowser() {
        CleartripSession session = CleartripSession.seededFrom(
                "ak_bmsc=ABC; bm_sz=DEF; _abck=GHI~-1~xyz~-1", API);

        assertThat(session.size()).isEqualTo(3);
        assertThat(session.cookieNames()).isEqualTo("_abck,ak_bmsc,bm_sz");
        assertThat(session.hasBotScoreCookie()).isTrue();
        assertThat(session.load(API))
                .extracting(Cookie::value)
                .contains("ABC", "DEF", "GHI~-1~xyz~-1");
    }

    @Test
    void toleratesAMissingOrBlankSeed() {
        assertThat(CleartripSession.seededFrom(null, API).size()).isZero();
        assertThat(CleartripSession.seededFrom("   ", API).size()).isZero();
        assertThat(CleartripSession.seededFrom("ak_bmsc=ABC", null).size()).isZero();
    }

    @Test
    void skipsMalformedPairsWithoutDiscardingTheRest() {
        CleartripSession session = CleartripSession.seededFrom(
                "ak_bmsc=ABC; ; =novalue; bm_sz=DEF;", API);

        assertThat(session.cookieNames()).isEqualTo("ak_bmsc,bm_sz");
    }

    @Test
    void keepsValuesContainingTheAkamaiAlphabet() {
        // _abck values carry ~, +, /, = and are the whole point of the seed.
        String abck = "47CF4A~-1~YAAQ+aB/c=d~0~-1~-1";
        CleartripSession session = CleartripSession.seededFrom("_abck=" + abck, API);

        assertThat(session.load(API)).singleElement()
                .extracting(Cookie::value).isEqualTo(abck);
    }

    @Test
    void reportsNoBotScoreCookieWhenTheSeedLacksOne() {
        CleartripSession session = CleartripSession.seededFrom("ak_bmsc=ABC", API);

        assertThat(session.hasBotScoreCookie()).isFalse();
    }

    @Test
    void storesCookiesIssuedByTheEdgeAndReplacesByName() {
        CleartripSession session = new CleartripSession();
        session.store(List.of(cookie("ak_bmsc", "first")));
        session.store(List.of(cookie("ak_bmsc", "second")));

        assertThat(session.load(API)).singleElement()
                .extracting(Cookie::value).isEqualTo("second");
    }

    @Test
    void dropsExpiredCookiesOnStoreAndOnLoad() {
        CleartripSession session = new CleartripSession();
        session.store(List.of(cookie("bm_sv", "live")));
        session.store(List.of(new Cookie.Builder()
                .name("bm_sv").value("dead").domain("www.cleartrip.com").path("/")
                .expiresAt(System.currentTimeMillis() - 1_000)
                .build()));

        assertThat(session.load(API)).isEmpty();
    }

    @Test
    void doesNotLeakCookiesAcrossHosts() {
        CleartripSession session = new CleartripSession();
        session.store(List.of(new Cookie.Builder()
                .name("_abck").value("value").hostOnlyDomain("evil.example").path("/")
                .build()));

        assertThat(session.load(API)).isEmpty();
    }

    @Test
    void identityFieldsAreStablePerSessionAndUniqueAcrossSessions() {
        CleartripSession one = new CleartripSession();
        CleartripSession two = new CleartripSession();

        assertThat(one.trackingId()).isEqualTo(one.trackingId());
        assertThat(one.trackingId()).isNotEqualTo(two.trackingId());
        assertThat(one.id()).isNotEqualTo(two.id());
    }

    @Test
    void carriesTheUserAgentOfTheBrowserThatMintedIt() {
        assertThat(new CleartripSession("UA/1.0").userAgent()).isEqualTo("UA/1.0");
        // Seeded and empty sessions were not minted by a browser, so they have none.
        assertThat(new CleartripSession().userAgent()).isNull();
        assertThat(CleartripSession.seededFrom("_abck=X", API).userAgent()).isNull();
    }

    @Test
    void readsTheAbckClearanceFieldForDiagnostics() {
        // Both of these were observed in one working browser session; the "-1" one was
        // served HTTP 200, which is why nothing is allowed to gate on this value.
        assertThat(CleartripSession.seededFrom("_abck=UUID~0~sensor~-1~-1~-1~tail", API)
                .clearanceState()).isEqualTo("0");
        assertThat(CleartripSession.seededFrom("_abck=UUID~-1~sensor~0~-1~-1~tail", API)
                .clearanceState()).isEqualTo("-1");
    }

    @Test
    void reportsNoClearanceStateWhenThereIsNoAbck() {
        assertThat(CleartripSession.seededFrom("ak_bmsc=ABC", API).clearanceState()).isNull();
        assertThat(CleartripSession.seededFrom("_abck=nofields", API).clearanceState()).isNull();
    }

    @Test
    void neverExposesCookieValuesInLoggableOutput() {
        CleartripSession session = CleartripSession.seededFrom("_abck=SECRET-TOKEN", API);

        assertThat(session.cookieNames()).doesNotContain("SECRET-TOKEN");
        assertThat(session.toString()).doesNotContain("SECRET-TOKEN");
    }

    private static Cookie cookie(String name, String value) {
        return new Cookie.Builder()
                .name(name).value(value).domain("www.cleartrip.com").path("/").build();
    }
}
