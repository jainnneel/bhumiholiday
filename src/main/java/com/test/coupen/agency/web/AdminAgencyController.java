package com.test.coupen.agency.web;

import com.test.coupen.agency.dto.AdminEnquiryView;
import com.test.coupen.agency.dto.AgencySettingsDto;
import com.test.coupen.agency.dto.AgentCouponRequest;
import com.test.coupen.agency.dto.AgentCouponView;
import com.test.coupen.agency.dto.AgentGroupDto;
import com.test.coupen.agency.dto.AgentTotalView;
import com.test.coupen.agency.dto.AgentView;
import com.test.coupen.agency.dto.ConfirmRequest;
import com.test.coupen.agency.dto.IssueRequest;
import com.test.coupen.agency.dto.PageOf;
import com.test.coupen.agency.model.EnquiryStatus;
import com.test.coupen.agency.service.AgencySettingsService;
import com.test.coupen.agency.service.AgentAccountService;
import com.test.coupen.agency.service.AgentAccountService.Decision;
import com.test.coupen.agency.service.AgentCouponService;
import com.test.coupen.agency.service.AgentEnquiryService;
import com.test.coupen.service.AdminAccessService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;

/** Travel agents, their coupons and their bookings. Every method starts with {@link AdminAccessService#requireAdmin}. */
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminAgencyController {

    public record DecisionRequest(@NotNull Decision decision) {
    }

    public record ActiveRequest(boolean active) {
    }

    private final AgentAccountService accountService;
    private final AgentCouponService couponService;
    private final AgentEnquiryService enquiryService;
    private final AgencySettingsService settingsService;
    private final AdminAccessService adminAccessService;

    @GetMapping("/agents")
    public ResponseEntity<List<AgentView>> agents(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        adminAccessService.requireAdmin(authorization);
        return privately(accountService.list());
    }

    @GetMapping("/agents/{id}")
    public ResponseEntity<AgentView> agent(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        adminAccessService.requireAdmin(authorization);
        return privately(accountService.get(id));
    }

    @PutMapping("/agents/{id}")
    public ResponseEntity<AgentView> decide(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, @RequestBody @Valid DecisionRequest request) {
        String admin = adminAccessService.requireAdmin(authorization);
        return privately(accountService.decide(id, request.decision(), admin));
    }

    @GetMapping("/agent-groups")
    public ResponseEntity<List<AgentGroupDto>> groups(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        adminAccessService.requireAdmin(authorization);
        return privately(accountService.groups());
    }

    @PostMapping("/agent-groups")
    public ResponseEntity<AgentGroupDto> createGroup(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgentGroupDto group) {
        adminAccessService.requireAdmin(authorization);
        return privately(accountService.saveGroup(null, group));
    }

    @PutMapping("/agent-groups/{id}")
    public ResponseEntity<AgentGroupDto> changeGroup(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, @RequestBody @Valid AgentGroupDto group) {
        adminAccessService.requireAdmin(authorization);
        return privately(accountService.saveGroup(id, group));
    }

    @GetMapping("/agent-coupons")
    public ResponseEntity<List<AgentCouponView>> coupons(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        adminAccessService.requireAdmin(authorization);
        return privately(couponService.listForAdmin());
    }

    @PostMapping("/agent-coupons")
    public ResponseEntity<List<AgentCouponView>> createCoupon(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgentCouponRequest coupon) {
        adminAccessService.requireAdmin(authorization);
        couponService.create(coupon);
        return privately(couponService.listForAdmin());
    }

    @PutMapping("/agent-coupons/{id}")
    public ResponseEntity<List<AgentCouponView>> setCouponActive(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, @RequestBody ActiveRequest request) {
        adminAccessService.requireAdmin(authorization);
        couponService.setActive(id, request.active());
        return privately(couponService.listForAdmin());
    }

    @GetMapping("/agent-enquiries")
    public ResponseEntity<PageOf<AdminEnquiryView>> enquiries(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestParam(required = false) EnquiryStatus status, @RequestParam(required = false) String number,
            @RequestParam(defaultValue = "0") int page) {
        adminAccessService.requireAdmin(authorization);
        return privately(enquiryService.listForAdmin(status, number, Math.max(page, 0), 25));
    }

    @PutMapping("/agent-enquiries/{id}/confirm")
    public ResponseEntity<AdminEnquiryView> confirm(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, @RequestBody @Valid ConfirmRequest request) {
        String admin = adminAccessService.requireAdmin(authorization);
        return privately(enquiryService.confirm(id, request, admin));
    }

    @PutMapping("/agent-enquiries/{id}/issue")
    public ResponseEntity<AdminEnquiryView> issue(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, @RequestBody @Valid IssueRequest request) {
        adminAccessService.requireAdmin(authorization);
        return privately(enquiryService.issue(id, request));
    }

    /** The PDF itself is the body. Read only after the admin check, and never more than we accept. */
    @PostMapping(value = "/agent-enquiries/{id}/ticket", consumes = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<AdminEnquiryView> saveTicket(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id, HttpServletRequest http) throws IOException {
        adminAccessService.requireAdmin(authorization);
        byte[] pdf = http.getInputStream().readNBytes(AgentEnquiryService.MAX_TICKET_BYTES + 1);
        return privately(enquiryService.saveTicket(id, pdf));
    }

    @GetMapping("/agent-enquiries/{id}/ticket")
    public ResponseEntity<byte[]> ticket(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        adminAccessService.requireAdmin(authorization);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_PDF)
                .body(enquiryService.ticket(id));
    }

    @PutMapping("/agent-enquiries/{id}/cancel")
    public ResponseEntity<AdminEnquiryView> cancel(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        adminAccessService.requireAdmin(authorization);
        return privately(enquiryService.cancel(id));
    }

    @GetMapping("/agent-totals")
    public ResponseEntity<List<AgentTotalView>> totals(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        adminAccessService.requireAdmin(authorization);
        return privately(enquiryService.totals());
    }

    @GetMapping("/agency-settings")
    public ResponseEntity<AgencySettingsDto> settings(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        adminAccessService.requireAdmin(authorization);
        return privately(settingsService.get());
    }

    @PutMapping("/agency-settings")
    public ResponseEntity<AgencySettingsDto> saveSettings(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid AgencySettingsDto settings) {
        adminAccessService.requireAdmin(authorization);
        return privately(settingsService.save(settings));
    }

    private static <T> ResponseEntity<T> privately(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
