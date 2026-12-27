package com.test.coupen.resources;

import com.test.coupen.dto.SiteSettingsDto;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.SiteSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** The website reads these on every visit. Only an admin can change them. */
@RestController
@RequiredArgsConstructor
public class SiteSettingsController {

    private final SiteSettingsService siteSettingsService;
    private final AdminAccessService adminAccessService;

    @GetMapping("/site-settings")
    public ResponseEntity<SiteSettingsDto> get() {
        // Not cached: a holiday or the train switch should show straight away.
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(siteSettingsService.get());
    }

    @PutMapping("/admin/settings")
    public SiteSettingsDto save(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody @Valid SiteSettingsDto settings) {
        adminAccessService.requireAdmin(authorization);
        return siteSettingsService.save(settings);
    }
}
