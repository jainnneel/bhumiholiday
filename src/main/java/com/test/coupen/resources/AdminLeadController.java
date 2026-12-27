package com.test.coupen.resources;

import com.test.coupen.dto.LeadBilling;
import com.test.coupen.dto.LeadPage;
import com.test.coupen.dto.LeadUpdateRequest;
import com.test.coupen.dto.LeadView;
import com.test.coupen.entity.LeadStatus;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.LeadCsvWriter;
import com.test.coupen.service.LeadService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Customers' names and phone numbers. Every method starts with {@link AdminAccessService#requireAdmin}. */
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminLeadController {

    private static final int MAX_PAGE_SIZE = 100;

    private final LeadService leadService;
    private final AdminAccessService adminAccessService;

    /** Lets the admin pages find out whether to show themselves. */
    @GetMapping("/me")
    public Map<String, String> me(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        return Map.of("email", adminAccessService.requireAdmin(authorization));
    }

    @GetMapping("/leads")
    public ResponseEntity<LeadPage> list(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestParam(required = false) LeadStatus status,
            @RequestParam(required = false) Boolean hasQuote,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        adminAccessService.requireAdmin(authorization);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(
                leadService.list(status, hasQuote, search, Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE)));
    }

    @PutMapping("/leads/{id}")
    public LeadView update(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id,
            @RequestBody @Valid LeadUpdateRequest change) {
        adminAccessService.requireAdmin(authorization);
        return leadService.update(id, change);
    }

    @GetMapping("/leads/{id}/billing")
    public ResponseEntity<LeadBilling> billing(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        adminAccessService.requireAdmin(authorization);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(leadService.billing(id));
    }

    @DeleteMapping("/leads/{id}")
    public ResponseEntity<Void> delete(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable("id") Long id) {
        adminAccessService.requireAdmin(authorization);
        leadService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/leads/export")
    public ResponseEntity<byte[]> export(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestParam(required = false) LeadStatus status,
            @RequestParam(required = false) Boolean hasQuote,
            @RequestParam(required = false) String search) {
        adminAccessService.requireAdmin(authorization);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=leads.csv")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(LeadCsvWriter.write(leadService.export(status, hasQuote, search)).getBytes(StandardCharsets.UTF_8));
    }
}
