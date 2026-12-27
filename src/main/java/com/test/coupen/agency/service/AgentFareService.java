package com.test.coupen.agency.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.agency.dto.AgencySettingsDto;
import com.test.coupen.agency.dto.AgentSearchRequest;
import com.test.coupen.agency.dto.AgentSearchResult;
import com.test.coupen.agency.dto.AgentSearchResult.Fare;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentSearchEntity;
import com.test.coupen.agency.model.AgentSearchRepository;
import com.test.coupen.agency.model.ServiceType;
import com.test.coupen.agency.service.AgencyConflictException.Code;
import com.test.coupen.agency.service.AgentPricing.Booking;
import com.test.coupen.agency.service.AgentPricing.Option;
import com.test.coupen.agency.service.AgentPricing.Price;
import com.test.coupen.service.FlightSearchValidator;
import com.test.coupen.service.FlightService;
import com.test.coupen.service.ResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** The normal flight search with agent prices on top. Remembers what it showed. */
@Service
@RequiredArgsConstructor
public class AgentFareService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);
    private static final TypeReference<List<RememberedFare>> FARES = new TypeReference<>() {
    };

    private final FlightService flightService;
    private final AgentCouponService couponService;
    private final AgencySettingsService settingsService;
    private final AgentSearchRepository searchRepository;
    private final ObjectMapper json;

    public AgentSearchResult search(AgentEntity agent, AgentSearchRequest request) throws IOException {
        FlightSearchValidator.validate(request.from(), request.to(), request.date(), request.adults(), request.children(), 0);
        if (!request.from().contains(", IN - ") || !request.to().contains(", IN - ")) {
            throw new IllegalArgumentException("Live fares are for flights within India. Ask us for this trip instead.");
        }
        // "null" is how the public search says "no coupon": the supplier prices come back unchanged.
        List<ResponseDto> flights = flightService.getData("", "", request.from(), request.to(), request.date(),
                request.adults(), request.children(), 0, "null");

        AgencySettingsDto settings = settingsService.get();
        List<Option> coupons = couponService.held(agent.getId());
        String searchId = UUID.randomUUID().toString().replace("-", "");
        List<Fare> shown = new ArrayList<>();
        List<RememberedFare> remembered = new ArrayList<>();
        for (ResponseDto flight : flights) {
            BigDecimal total = new BigDecimal(flight.getPrice()).setScale(2, RoundingMode.HALF_UP);
            Booking booking = new Booking(total, BigDecimal.ZERO, request.adults() + request.children());
            Price price = AgentPricing.best(coupons, ServiceType.FLIGHT, booking, settings.maxPercent(ServiceType.FLIGHT));
            String code = price.coupon() == null ? null : price.coupon().getCode();
            shown.add(new Fare(searchId + "-" + remembered.size(), flight, total, price.discount(), price.agentPrice(), code, price.reason()));
            remembered.add(new RememberedFare(city(request.from()) + " to " + city(request.to()), details(flight, request),
                    booking.passengers(), total, booking.infantFare(), price.discount(), price.agentPrice(),
                    price.coupon() == null ? null : price.coupon().getId(), code));
        }

        Instant now = Instant.now();
        AgentSearchEntity search = new AgentSearchEntity();
        search.setId(searchId);
        search.setAgentId(agent.getId());
        search.setExpiresAt(now.plus(Duration.ofMinutes(settings.fareMinutes())));
        search.setFares(json.writeValueAsString(remembered));
        searchRepository.save(search);
        searchRepository.deleteExpiredBefore(now.minus(Duration.ofDays(1)));
        return new AgentSearchResult(search.getExpiresAt(), shown);
    }

    /** @throws AgencyConflictException when the fare is too old, or was shown to someone else */
    RememberedFare recall(Long agentId, String ref) {
        int dash = ref.lastIndexOf('-');
        List<RememberedFare> fares = searchRepository.findByIdAndAgentId(ref.substring(0, dash), agentId)
                .filter(search -> search.getExpiresAt().isAfter(Instant.now()))
                .map(search -> read(search.getFares()))
                .orElseThrow(AgentFareService::tooOld);
        int index = Integer.parseInt(ref.substring(dash + 1));
        if (index >= fares.size()) {
            throw tooOld();
        }
        return fares.get(index);
    }

    private static AgencyConflictException tooOld() {
        return new AgencyConflictException(Code.SEARCH_AGAIN, "This fare is too old to use. Please search again.");
    }

    private List<RememberedFare> read(String fares) {
        try {
            return json.readValue(fares, FARES);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("A remembered search cannot be read", e);
        }
    }

    private static String details(ResponseDto flight, AgentSearchRequest request) {
        List<String> keys = flight.getSectorKeys();
        // "6E-6345-AMD-GOI-1788691500|…" gives "6E-6345"
        String numbers = keys == null || keys.isEmpty() ? "" : Stream.of(keys.get(0).split("\\|"))
                .map(leg -> leg.split("-")).filter(parts -> parts.length >= 2)
                .map(parts -> parts[0] + "-" + parts[1]).collect(Collectors.joining(", "));
        String from = flight.getFromCode() == null ? flight.getFrom() : flight.getFromCode();
        String to = flight.getToCode() == null ? flight.getTo() : flight.getToCode();
        return String.join("\n",
                (flight.getFlightName() + " " + numbers).trim(),
                from + " " + flight.getFromTime() + " to " + to + " " + flight.getToTime() + ", " + flight.getDuration(),
                DAY.format(LocalDate.parse(request.date())),
                count(request.adults(), "adult", "adults")
                        + (request.children() > 0 ? ", " + count(request.children(), "child", "children") : ""));
    }

    private static String count(int number, String one, String many) {
        return number + " " + (number == 1 ? one : many);
    }

    private static String city(String airportLabel) {
        return airportLabel.split(",", 2)[0].trim();
    }
}
