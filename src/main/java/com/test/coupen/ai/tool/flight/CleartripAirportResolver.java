package com.test.coupen.ai.tool.flight;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.service.FlightService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Resolves airports through the existing {@link FlightService#getFlightResult(String)} endpoint —
 * the very same lookup the web widget uses — so the AI channel and the web channel can never
 * disagree about what "Delhi" means.
 *
 * <p>Results are memoised in a bounded LRU. Airport metadata is effectively static, and the
 * lookup sits on the critical path of every flight search; caching removes one network hop per
 * city per conversation. A cache miss (or a cache that was never populated) simply falls through
 * to the upstream call — the cache is never a source of truth and never breaks the flow.</p>
 */
@Component
public class CleartripAirportResolver implements AirportResolver {

    private static final Logger log = LoggerFactory.getLogger(CleartripAirportResolver.class);

    private final FlightService flightService;
    private final ObjectMapper objectMapper;
    private final Map<String, Airport> cache;

    public CleartripAirportResolver(FlightService flightService,
                                    ObjectMapper objectMapper,
                                    TravelAgentProperties properties) {
        this.flightService = flightService;
        this.objectMapper = objectMapper;
        int maxEntries = properties.getFlight().getAirportCacheMaxEntries();
        this.cache = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Airport> eldest) {
                return size() > maxEntries;
            }
        });
    }

    @Override
    public Optional<Airport> resolve(String keyword) throws IOException {
        if (!StringUtils.hasText(keyword)) {
            return Optional.empty();
        }
        String normalised = keyword.trim().toLowerCase(Locale.ROOT);

        Airport cached = cache.get(normalised);
        if (cached != null) {
            log.debug("Airport cache hit for '{}' -> {}", normalised, cached.iataCode());
            return Optional.of(cached);
        }

        String rawJson = flightService.getFlightResult(keyword.trim());
        Optional<Airport> resolved = pickBestMatch(rawJson, keyword.trim());
        resolved.ifPresent(airport -> cache.put(normalised, airport));

        if (resolved.isEmpty()) {
            log.warn("Airport lookup returned no usable match for keyword '{}'", keyword);
        }
        return resolved;
    }

    /**
     * The provider returns an ordered array of {@code {k, v}} pairs, most relevant first.
     * We keep that ordering but promote an exact IATA hit when the customer typed a code.
     */
    private Optional<Airport> pickBestMatch(String rawJson, String keyword) throws IOException {
        if (!StringUtils.hasText(rawJson)) {
            return Optional.empty();
        }

        List<CleartripPlace> places;
        try {
            places = objectMapper.readValue(rawJson, new com.fasterxml.jackson.core.type.TypeReference<>() {
            });
        } catch (Exception ex) {
            // Upstream occasionally answers with an HTML error page instead of JSON.
            log.error("Unable to parse airport lookup response for keyword '{}'", keyword, ex);
            throw new IOException("Malformed airport lookup response", ex);
        }

        if (places == null || places.isEmpty()) {
            return Optional.empty();
        }

        List<Airport> candidates = places.stream()
                .map(CleartripPlace::toAirport)
                .flatMap(Optional::stream)
                .toList();

        if (candidates.isEmpty()) {
            return Optional.empty();
        }

        if (keyword.length() == 3) {
            Optional<Airport> exactCode = candidates.stream()
                    .filter(a -> a.iataCode().equalsIgnoreCase(keyword))
                    .findFirst();
            if (exactCode.isPresent()) {
                return exactCode;
            }
        }
        return Optional.of(candidates.get(0));
    }

    /** Provider payload: {@code {"k":"DEL","v":"Delhi, IN - Indira Gandhi Intl (DEL)"}}. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    private record CleartripPlace(String k, String v) {

        Optional<Airport> toAirport() {
            if (!StringUtils.hasText(v)) {
                return Optional.empty();
            }
            int openParen = v.indexOf('(');
            int closeParen = v.indexOf(')');
            int comma = v.indexOf(',');

            // FlightService.getData() indexes on exactly these three markers. If any is
            // missing the label is unusable downstream, so discard the candidate here
            // rather than letting getData() blow up with a StringIndexOutOfBounds.
            if (openParen < 0 || closeParen <= openParen + 1 || comma <= 0) {
                return Optional.empty();
            }
            String code = v.substring(openParen + 1, closeParen).trim();
            String city = v.substring(0, comma).trim();
            if (code.length() != 3 || !StringUtils.hasText(city)) {
                return Optional.empty();
            }
            return Optional.of(new Airport(code.toUpperCase(Locale.ROOT), city, v));
        }
    }
}
