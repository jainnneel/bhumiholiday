package com.test.coupen.service;

import com.google.gson.Gson;
import com.google.gson.JsonSyntaxException;
import okhttp3.HttpUrl;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

/**
 * HTTP client for the Flipkart Travel flight-search endpoint.
 *
 * <p>Replaces the direct Cleartrip {@code /flight/search/v2} call, which now answers
 * HTTP 403 at the edge. Flipkart Travel is served by the same inventory but is reachable
 * with plain headers — no cookie jar, no browser session, no bot-challenge handling.</p>
 *
 * <p>Responsibilities, and nothing else:</p>
 * <ol>
 *   <li>build the search URL,</li>
 *   <li>execute the GET with the headers the endpoint expects,</li>
 *   <li>deserialise the body into {@link FlipkartSearchResponse}.</li>
 * </ol>
 *
 * <p>Field mapping lives in {@link FlipkartResponseAdapter}; pricing lives in
 * {@code FlightService}.</p>
 */
@Component
public class FlipkartFlightApiClient {

    private static final Logger log = LoggerFactory.getLogger(FlipkartFlightApiClient.class);

    /** Longest error body we echo into an exception message — enough to identify a block page. */
    private static final int ERROR_SNIPPET_LENGTH = 300;

    private static final SecureRandom TRACE_RANDOM = new SecureRandom();

    private final String baseUrl;
    private final String grantToken;
    private final OkHttpClient httpClient;
    private final Gson gson = new Gson();

    public FlipkartFlightApiClient(
            @Value("${flipkart.flight.api.url:https://travel.flipkart.com/node/flight/search}")
            String baseUrl,
            @Value("${flipkart.flight.api.grant-token:xc9mdqgl3DmW}")
            String grantToken,
            @Value("${flipkart.flight.api.timeout-seconds:20}")
            int timeoutSeconds) {

        this.baseUrl = baseUrl;
        this.grantToken = grantToken;
        // The shared OkHttpClient this replaced had no timeouts at all: a supplier stall
        // pinned a request thread indefinitely. A search is user-facing, so bound it.
        this.httpClient = new OkHttpClient.Builder()
                .connectTimeout(Duration.ofSeconds(timeoutSeconds))
                .readTimeout(Duration.ofSeconds(timeoutSeconds))
                .writeTimeout(Duration.ofSeconds(timeoutSeconds))
                .callTimeout(Duration.ofSeconds(timeoutSeconds * 2L))
                .connectionPool(new okhttp3.ConnectionPool(10, 5, TimeUnit.MINUTES))
                .build();
    }

    /**
     * Runs a one-way economy search.
     *
     * @param fromCode IATA origin code, e.g. {@code "AMD"}
     * @param toCode   IATA destination code, e.g. {@code "DEL"}
     * @param date     departure date as {@code "DD/MM/YYYY"} — the format
     *                 {@code FlightService} already produces
     * @param adults   adult count (at least 1)
     * @param children child count
     * @param infants  infant count
     * @return the parsed payload; never null, though {@code cards} may be null/empty
     * @throws IOException on transport failure, a non-2xx response, a body that is not the
     *                     expected JSON (edge block pages arrive as HTML), or a supplier-side
     *                     error payload
     */
    public FlipkartSearchResponse search(String fromCode, String toCode, String date,
                                         int adults, int children, int infants) throws IOException {

        HttpUrl url = buildUrl(fromCode, toCode, date, adults, children, infants);
        Request request = buildRequest(url);

        try (Response response = httpClient.newCall(request).execute()) {
            ResponseBody body = response.body();
            // Read once: body() is a one-shot stream, and we need it for both the success
            // path and the diagnostic message on failure.
            String payload = (body != null) ? body.string() : "";

            if (!response.isSuccessful()) {
                // 403 is the signature of an edge bot-block rather than a bad search, and it
                // is the failure that forced this migration — keep it distinguishable in logs.
                log.warn("Flipkart flight search failed: status={} route={}->{} date={} pax={}/{}/{}",
                        response.code(), fromCode, toCode, date, adults, children, infants);
                throw new IOException("Flipkart flight search returned HTTP " + response.code()
                        + " for " + fromCode + "->" + toCode + " on " + date
                        + ": " + snippet(payload));
            }

            if (payload.isBlank()) {
                throw new IOException("Flipkart flight search returned an empty body for "
                        + fromCode + "->" + toCode + " on " + date);
            }

            FlipkartSearchResponse parsed;
            try {
                parsed = gson.fromJson(payload, FlipkartSearchResponse.class);
            } catch (JsonSyntaxException ex) {
                // A challenge/maintenance page comes back as HTML with a 200. Surfacing it as
                // an IOException keeps a null from reaching the adapter as "no flights found".
                throw new IOException("Flipkart flight search returned a non-JSON body for "
                        + fromCode + "->" + toCode + " on " + date + ": " + snippet(payload), ex);
            }

            if (parsed == null) {
                throw new IOException("Flipkart flight search returned an unparseable body for "
                        + fromCode + "->" + toCode + " on " + date + ": " + snippet(payload));
            }

            // The endpoint reports rejected searches as {"status":"error","statusCode":400}.
            // Treat it as a failure rather than silently quoting an empty result list.
            if ("error".equalsIgnoreCase(parsed.status)) {
                throw new IOException("Flipkart flight search rejected " + fromCode + "->" + toCode
                        + " on " + date + " with statusCode=" + parsed.statusCode);
            }

            return parsed;
        }
    }

    /**
     * Builds the search URL. Query parameters and their order mirror the endpoint's own
     * mobile client; {@code responseType=jsonV3} is what selects the card-shaped payload
     * {@link FlipkartResponseAdapter} expects.
     */
    private HttpUrl buildUrl(String fromCode, String toCode, String date,
                             int adults, int children, int infants) {

        HttpUrl parsed = HttpUrl.parse(baseUrl);
        if (parsed == null) {
            throw new IllegalStateException(
                    "flipkart.flight.api.url is not a valid HTTP URL: " + baseUrl);
        }

        return parsed.newBuilder()
                .addQueryParameter("from", fromCode)
                .addQueryParameter("source_header", "")
                .addQueryParameter("to", toCode)
                .addQueryParameter("destination_header", "")
                .addQueryParameter("depart_date", date)
                .addQueryParameter("class", "Economy")
                .addQueryParameter("adults", String.valueOf(adults))
                .addQueryParameter("childs", String.valueOf(children))
                .addQueryParameter("infants", String.valueOf(infants))
                .addQueryParameter("mobileApp", "true")
                .addQueryParameter("intl", "n")
                .addQueryParameter("responseType", "jsonV3")
                .addQueryParameter("source", "MOBILE")
                .addQueryParameter("utm_currency", "INR")
                .build();
    }

    /**
     * Headers are the ones the endpoint's Android client sends, kept verbatim — the endpoint
     * keys off {@code X-traffic-source}, {@code app-agent} and {@code api-version}, and a
     * mismatched User-Agent is what the edge scores against.
     *
     * <p>Two deliberate departures from the captured request:</p>
     * <ul>
     *   <li>No {@code Cookie}: the captured jar holds expired Akamai bot cookies. Replaying a
     *       stale {@code bm_sv} is a stronger block signal than sending none, and the endpoint
     *       answers 200 without one.</li>
     *   <li>{@code traceparent} carries fresh ids per call rather than the captured constant,
     *       which every request would otherwise share — a trivial fingerprint, and useless for
     *       tracing.</li>
     * </ul>
     *
     * <p>{@code Accept-Encoding}, {@code Host} and {@code Connection} are left to OkHttp, which
     * negotiates and transparently decompresses gzip.</p>
     */
    private Request buildRequest(HttpUrl url) {
        return new Request.Builder()
                .url(url)
                .header("Accept", "application/json")
                .header("Accept-Language", "en,en-US;q=0.9")
                .header("Cache-Control", "no-cache")
                .header("Pragma", "no-cache")
                .header("Expires", "0")
                .header("api-version", "3.0")
                .header("app-agent", "AndroidApp")
                .header("grant-token", grantToken)
                .header("r_lang", "")
                .header("Preferred-Language", "")
                .header("X-traffic-source", "flipkart")
                .header("X_CT_SOURCETYPE", "MOBILE")
                .header("X-Requested-With", "com.flipkart.android")
                .header("Sec-Fetch-Site", "same-origin")
                .header("Sec-Fetch-Mode", "cors")
                .header("Sec-Fetch-Dest", "empty")
                .header("traceparent", newTraceParent())
                .header("User-Agent", "Mozilla/5.0 (Linux; Android 5.1.1; G011A Build/LMY48Z; wv) "
                        + "AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/83.0.4103.120 "
                        + "Mobile Safari/537.36 Mobile "
                        + "[Flipkart/com.flipkart.android/2070000/8.7/UltraSDK/95/4.0.6]")
                .header("Referer", "https://travel.flipkart.com/travel/flights/search")
                .build();
    }

    /** A W3C {@code traceparent}: version 00, random 16-byte trace id and 8-byte span id, sampled. */
    private static String newTraceParent() {
        byte[] traceId = new byte[16];
        byte[] spanId = new byte[8];
        TRACE_RANDOM.nextBytes(traceId);
        TRACE_RANDOM.nextBytes(spanId);
        return "00-" + hex(traceId) + "-" + hex(spanId) + "-01";
    }

    private static String hex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
    }

    private static String snippet(String payload) {
        if (payload == null || payload.isEmpty()) return "<empty body>";
        return payload.length() <= ERROR_SNIPPET_LENGTH
                ? payload
                : payload.substring(0, ERROR_SNIPPET_LENGTH) + "...";
    }
}
