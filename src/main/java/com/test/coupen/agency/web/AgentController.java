package com.test.coupen.agency.web;

import com.test.coupen.agency.dto.AgentApplication;
import com.test.coupen.agency.dto.AgentBookingRequest;
import com.test.coupen.agency.dto.AgentCouponView;
import com.test.coupen.agency.dto.AgentEnquiryView;
import com.test.coupen.agency.dto.AgentSearchRequest;
import com.test.coupen.agency.dto.AgentSearchResult;
import com.test.coupen.agency.dto.AgentView;
import com.test.coupen.agency.dto.PageOf;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.service.AgentAccountService;
import com.test.coupen.agency.service.AgentCouponService;
import com.test.coupen.agency.service.AgentEnquiryService;
import com.test.coupen.agency.service.AgentFareService;
import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.RequestLimiter;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

/**
 * For travel agents. Applying and reading one's own status need a sign-in; everything else starts
 * with {@link AgentAccountService#requireApproved}. Nothing here may be cached: it holds agent prices.
 */
@RestController
@RequestMapping("/agent")
@RequiredArgsConstructor
public class AgentController {

    private final AgentAccountService accountService;
    private final AgentFareService fareService;
    private final AgentCouponService couponService;
    private final AgentEnquiryService enquiryService;
    private final LoginSessionService loginSessionService;
    private final RequestLimiter requestLimiter;

    @PostMapping("/apply")
    public ResponseEntity<AgentView> apply(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgentApplication form, HttpServletRequest http) {
        String email = loginSessionService.requireEmail(authorization);
        if (!requestLimiter.allow("agent-apply", http, 10, Duration.ofHours(1))) {
            throw new TooManyRequestsException("Too many applications at once. Please try again in an hour.");
        }
        return privately(accountService.apply(email, form));
    }

    /** The signed-in person's own application, whatever its status. 404 when they never applied. */
    @GetMapping("/me")
    public ResponseEntity<AgentView> me(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        return privately(accountService.find(loginSessionService.requireEmail(authorization))
                .orElseThrow(() -> new EntityNotFoundException("You have not applied for an agent account.")));
    }

    @PostMapping("/flights/search")
    public ResponseEntity<AgentSearchResult> search(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgentSearchRequest request) throws IOException {
        AgentEntity agent = accountService.requireApproved(authorization);
        return privately(fareService.search(agent, request));
    }

    @GetMapping("/coupons")
    public ResponseEntity<List<AgentCouponView>> coupons(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        AgentEntity agent = accountService.requireApproved(authorization);
        return privately(couponService.listForAgent(agent.getId()));
    }

    @GetMapping("/enquiries")
    public ResponseEntity<PageOf<AgentEnquiryView>> enquiries(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        AgentEntity agent = accountService.requireApproved(authorization);
        return privately(enquiryService.listForAgent(agent.getId(), Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
    }

    @PostMapping("/enquiries")
    public ResponseEntity<AgentEnquiryView> create(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgentBookingRequest request) {
        AgentEntity agent = accountService.requireApproved(authorization);
        return privately(enquiryService.create(agent, request));
    }

    @PostMapping("/enquiries/{id}/cancel")
    public ResponseEntity<AgentEnquiryView> cancel(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        AgentEntity agent = accountService.requireApproved(authorization);
        return privately(enquiryService.cancelByAgent(agent.getId(), id));
    }

    @GetMapping("/enquiries/{id}/ticket")
    public ResponseEntity<byte[]> ticket(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        AgentEntity agent = accountService.requireApproved(authorization);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_PDF)
                .body(enquiryService.ticketForAgent(agent.getId(), id));
    }

    private static <T> ResponseEntity<T> privately(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
