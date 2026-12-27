package com.test.coupen.resources;

import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.dto.LeadCreatedResponse;
import com.test.coupen.dto.LeadRequest;
import com.test.coupen.service.LeadService;
import com.test.coupen.service.RequestLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Optional;

/** The only public part of leads: sending one. Reading them is in {@link AdminLeadController}. */
@RestController
@RequiredArgsConstructor
public class LeadController {

    private final LeadService leadService;
    private final RequestLimiter requestLimiter;

    @PostMapping("/leads")
    public ResponseEntity<LeadCreatedResponse> create(@RequestBody @Valid LeadRequest request, HttpServletRequest http) {
        Optional<String> alreadySaved = leadService.findNumber(request.requestId());
        if (alreadySaved.isPresent()) {
            return ResponseEntity.ok(new LeadCreatedResponse(alreadySaved.get()));
        }
        if (!requestLimiter.allow("lead", http, 20, Duration.ofMinutes(10))) {
            throw new TooManyRequestsException("Too many enquiries at once. Please message us on WhatsApp.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(new LeadCreatedResponse(leadService.create(request)));
    }
}
