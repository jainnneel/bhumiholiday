package com.test.coupen.resources;

import com.test.coupen.dto.PassportParseRequest;
import com.test.coupen.dto.PassportParseResponse;
import com.test.coupen.service.passport.PassportExtractionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Parses passport OCR text into structured traveller details.
 *
 * <p>The endpoint takes text rather than an image because recognition runs in the browser: the
 * passport photograph never leaves the traveller's device. What arrives here is therefore
 * ordinary untrusted input, and its trustworthiness comes from the ICAO check digits recomputed
 * downstream, not from where it claims to have come from.</p>
 *
 * <p>A scan that is read but fails a check digit is a {@code 200} carrying
 * {@link PassportParseResponse.Status#PARTIAL}, not an error — the request succeeded and the
 * per-field verdicts are the answer. {@code 422} is reserved for text with no readable zone in
 * it at all. Blanket validation failures are handled by {@code GlobalExceptionHandler}.</p>
 */
@RestController
@RequestMapping("/api/passport")
@RequiredArgsConstructor
public class PassportController {

    private final PassportExtractionService extractionService;

    @PostMapping("/parse")
    public ResponseEntity<PassportParseResponse> parse(
            @Valid @RequestBody PassportParseRequest request) {

        PassportParseResponse response = extractionService.extract(request);

        if (response.status() == PassportParseResponse.Status.FAILED) {
            return ResponseEntity.unprocessableEntity().body(response);
        }
        return ResponseEntity.ok(response);
    }
}
