package com.test.coupen.service;

import com.test.coupen.service.cleartrip.CleartripBlockedException;
import com.test.coupen.service.cleartrip.CleartripSession;
import com.test.coupen.service.cleartrip.CleartripSessionProvider;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Covers the behaviour that the Akamai block exposed: cookies must survive between
 * calls, an edge block must be distinguishable and retried on a fresh session, and a
 * non-JSON body must not reach the adapter as null.
 */
class NewApiClientTest {

    /** The Akamai "Access Denied" page, as served by the edge. */
    private static final String ACCESS_DENIED_BODY = """
            <HTML><HEAD>
            <TITLE>Access Denied</TITLE>
            </HEAD><BODY>
            <H1>Access Denied</H1>
            You don't have permission to access "http://www.cleartrip.com/flight/search/v2?" on this server.<P>
            Reference #18.ef8c4017.1789502192.12668ba1
            </BODY></HTML>
            """;

    private static final String SEARCH_BODY = "{\"flights\":{},\"fares\":{}}";

    private MockWebServer server;
    private RecordingSessionProvider sessionProvider;

    @BeforeEach
    void startServer() throws IOException {
        server = new MockWebServer();
        server.start();
        sessionProvider = new RecordingSessionProvider();
    }

    @AfterEach
    void stopServer() throws IOException {
        server.shutdown();
    }

    private NewApiClient client() {
        return client(2);
    }

    private NewApiClient client(int maxAttempts) {
        return new NewApiClient(
                sessionProvider,
                server.url("/flight/search/v2").toString(),
                server.url("/flights/results").toString(),
                maxAttempts, 5, 5, 10);
    }

    private NewCleartripResponse search(NewApiClient client) throws IOException {
        return client.fetchFlights("AMD", "BOM", "Ahmedabad", "Mumbai", "18/09/2026", 1, 0, 0);
    }

    private static MockResponse json(String body) {
        return new MockResponse()
                .setResponseCode(200)
                .setHeader("content-type", "application/json")
                .setBody(body);
    }

    private static MockResponse accessDenied() {
        return new MockResponse()
                .setResponseCode(403)
                .setHeader("content-type", "text/html")
                .setBody(ACCESS_DENIED_BODY);
    }

    @Test
    void parsesASuccessfulSearch() throws Exception {
        server.enqueue(json(SEARCH_BODY));

        NewCleartripResponse response = search(client());

        assertThat(response).isNotNull();
        assertThat(response.flights).isEmpty();
        assertThat(response.fares).isEmpty();
    }

    @Test
    void sendsBrowserConsistentHeaders() throws Exception {
        server.enqueue(json(SEARCH_BODY));

        search(client());
        RecordedRequest request = server.takeRequest();

        // Chrome does not send these on an XHR; the old client did, which is a bot tell.
        assertThat(request.getHeader("cache-control")).isNull();
        assertThat(request.getHeader("pragma")).isNull();

        assertThat(request.getHeader("accept")).isEqualTo("*/*");
        assertThat(request.getHeader("caller")).isEqualTo("UI");
        assertThat(request.getHeader("channel")).isEqualTo("desktop");
        assertThat(request.getHeader("partner-id")).isEqualTo("10000000");

        // sec-fetch-site: same-origin is only truthful alongside a same-host referer.
        assertThat(request.getHeader("sec-fetch-site")).isEqualTo("same-origin");
        assertThat(request.getHeader("referer"))
                .startsWith(server.url("/flights/results").toString())
                .contains("from=AMD")
                .contains("to=BOM");

        // The claimed Chrome version must agree across both headers.
        assertThat(request.getHeader("user-agent")).contains("Chrome/152.0.0.0");
        assertThat(request.getHeader("sec-ch-ua")).contains("\"Google Chrome\";v=\"152\"");

        // The tracking id is the session's, so it stays stable across that session.
        assertThat(request.getHeader("x-unified-header"))
                .contains(sessionProvider.current().trackingId());
    }

    @Test
    void replaysTheUserAgentOfTheBrowserThatMintedTheSession() throws Exception {
        // Akamai files the sensor telemetry against a UA. A session minted by Chromium
        // 141 must not be replayed claiming Chrome 152, or the mismatch gives it away.
        sessionProvider = new RecordingSessionProvider(
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
                        + "Chrome/141.0.0.0 Safari/537.36");
        server.enqueue(json(SEARCH_BODY));

        search(client());
        RecordedRequest request = server.takeRequest();

        assertThat(request.getHeader("user-agent")).contains("Chrome/141.0.0.0").contains("Linux");
        assertThat(request.getHeader("sec-ch-ua")).contains("\"Google Chrome\";v=\"141\"");
        assertThat(request.getHeader("sec-ch-ua-platform")).isEqualTo("\"Linux\"");
    }

    @Test
    void reusesCookiesIssuedByTheEdgeOnLaterRequests() throws Exception {
        server.enqueue(json(SEARCH_BODY)
                .addHeader("Set-Cookie", "ak_bmsc=EDGE-ISSUED; Path=/")
                .addHeader("Set-Cookie", "bm_sz=SESSION-SZ; Path=/"));
        server.enqueue(json(SEARCH_BODY));

        NewApiClient client = client();
        search(client);
        search(client);

        RecordedRequest first = server.takeRequest();
        RecordedRequest second = server.takeRequest();

        // The regression this fixes: CookieJar.NO_COOKIES dropped these, so every call
        // arrived at Akamai as an unknown first-time client.
        assertThat(first.getHeader("Cookie")).isNull();
        assertThat(second.getHeader("Cookie"))
                .contains("ak_bmsc=EDGE-ISSUED")
                .contains("bm_sz=SESSION-SZ");
    }

    @Test
    void treatsAnAccessDeniedPageAsABlockAndRotatesTheSession() {
        server.enqueue(accessDenied());
        server.enqueue(accessDenied());

        CleartripSession first = sessionProvider.current();

        assertThatThrownBy(() -> search(client()))
                .isInstanceOf(CleartripBlockedException.class)
                .hasMessageContaining("Akamai")
                .extracting(e -> ((CleartripBlockedException) e).getHttpStatus())
                .isEqualTo(403);

        assertThat(server.getRequestCount()).isEqualTo(2);
        assertThat(sessionProvider.invalidations.get()).isEqualTo(2);
        assertThat(sessionProvider.current()).isNotSameAs(first);
    }

    @Test
    void retriesOnAFreshSessionAndSucceeds() throws Exception {
        server.enqueue(accessDenied());
        server.enqueue(json(SEARCH_BODY));

        NewCleartripResponse response = search(client());

        assertThat(response).isNotNull();
        assertThat(server.getRequestCount()).isEqualTo(2);
        assertThat(sessionProvider.invalidations.get()).isEqualTo(1);
    }

    @Test
    void doesNotRetryWhenOnlyOneAttemptIsConfigured() {
        server.enqueue(accessDenied());

        assertThatThrownBy(() -> search(client(1)))
                .isInstanceOf(CleartripBlockedException.class);

        assertThat(server.getRequestCount()).isEqualTo(1);
    }

    @Test
    void treatsAnHtmlChallengeServedWith200AsABlock() {
        // Akamai also serves interstitials with a 200 status.
        MockResponse challenge = new MockResponse()
                .setResponseCode(200)
                .setHeader("content-type", "text/html")
                .setBody("<!doctype html><html><body>Please enable JavaScript</body></html>");
        server.enqueue(challenge);
        server.enqueue(challenge);

        assertThatThrownBy(() -> search(client()))
                .isInstanceOf(CleartripBlockedException.class);
    }

    @Test
    void failsClearlyRatherThanReturningNullForAnUnparseableBody() {
        server.enqueue(json("not json at all"));

        assertThatThrownBy(() -> search(client()))
                .isInstanceOf(IOException.class)
                .isNotInstanceOf(CleartripBlockedException.class)
                .hasMessageContaining("non-JSON body");
    }

    @Test
    void failsClearlyRatherThanReturningNullForAJsonNullDocument() {
        // Gson maps "null" to a null object; the old code handed that to the adapter.
        server.enqueue(json("null"));

        assertThatThrownBy(() -> search(client()))
                .isInstanceOf(IOException.class)
                .hasMessageContaining("empty JSON document");
    }

    @Test
    void returnsAnEmptyShellForAnEmptyBody() throws Exception {
        server.enqueue(json(""));

        NewCleartripResponse response = search(client());

        assertThat(response).isNotNull();
        assertThat(response.flights).isNull();
    }

    @Test
    void reportsAServerErrorAsAPlainIoFailureWithoutRotatingTheSession() {
        server.enqueue(new MockResponse()
                .setResponseCode(500)
                .setHeader("content-type", "application/json")
                .setBody("{\"error\":\"boom\"}"));

        assertThatThrownBy(() -> search(client()))
                .isInstanceOf(IOException.class)
                .isNotInstanceOf(CleartripBlockedException.class)
                .hasMessageContaining("HTTP 500");

        // A 5xx is the supplier's problem, not the session's — rotating would throw away
        // a perfectly good Akamai session and burn the seed.
        assertThat(sessionProvider.invalidations.get()).isZero();
        assertThat(server.getRequestCount()).isEqualTo(1);
    }

    @Test
    void encodesSearchParametersRatherThanConcatenatingThem() throws Exception {
        server.enqueue(json(SEARCH_BODY));

        search(client());
        RecordedRequest request = server.takeRequest();

        assertThat(request.getRequestUrl()).isNotNull();
        assertThat(request.getRequestUrl().queryParameter("origin")).isEqualTo("AMD - Ahmedabad, IN");
        assertThat(request.getRequestUrl().queryParameter("depart_date")).isEqualTo("18/09/2026");
        assertThat(request.getRequestUrl().queryParameter("adults")).isEqualTo("1");
    }

    /** In-memory provider that records rotations, so the retry path can be asserted. */
    private static final class RecordingSessionProvider implements CleartripSessionProvider {

        private final String userAgent;
        private final AtomicReference<CleartripSession> session;
        private final AtomicInteger invalidations = new AtomicInteger();

        RecordingSessionProvider() {
            this(null);
        }

        RecordingSessionProvider(String userAgent) {
            this.userAgent = userAgent;
            this.session = new AtomicReference<>(new CleartripSession(userAgent));
        }

        @Override
        public CleartripSession current() {
            return session.get();
        }

        @Override
        public boolean invalidate(CleartripSession stale) {
            invalidations.incrementAndGet();
            return session.compareAndSet(stale, new CleartripSession(userAgent));
        }
    }
}
