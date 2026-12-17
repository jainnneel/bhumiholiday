package com.test.coupen.resources;

import com.test.coupen.service.passport.MrzParser;
import com.test.coupen.service.passport.PassportExtractionService;
import com.test.coupen.service.passport.VisualZoneParser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Covers the HTTP contract: status codes, JSON field names and date format.
 *
 * <p>The real parser is wired in rather than mocked — the point of the endpoint is the
 * verification it performs, and a mock would assert only that a controller calls a service.</p>
 */
@WebMvcTest(controllers = PassportController.class)
@Import(PassportControllerTest.RealParsers.class)
class PassportControllerTest {

    private static final String LINE_1 = "P<INDTANDON<<SHIVAY" + "<".repeat(25);
    private static final String LINE_2 = "B9402031<8IND1707018M2901075<<<<<<<<<<<<<<08";

    /**
     * Must be {@code @TestConfiguration}, not {@code @Configuration}: a nested
     * {@code @Configuration} is taken as the context's primary configuration and would replace
     * the Boot application class, leaving no controllers registered at all.
     */
    @TestConfiguration
    static class RealParsers {
        @Bean
        PassportExtractionService passportExtractionService() {
            return new PassportExtractionService(new MrzParser(), new VisualZoneParser());
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("returns 200 and the extracted details for a readable zone")
    void returnsDetailsForReadableZone() throws Exception {
        mockMvc.perform(post("/api/passport/parse")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(null, LINE_1, LINE_2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VERIFIED"))
                .andExpect(jsonPath("$.details.passportNumber").value("B9402031"))
                .andExpect(jsonPath("$.details.surname").value("TANDON"))
                .andExpect(jsonPath("$.details.givenNames").value("SHIVAY"))
                .andExpect(jsonPath("$.details.nationality").value("INDIAN"))
                // ISO-8601 on the wire; the client formats for display.
                .andExpect(jsonPath("$.details.dateOfBirth").value("2017-07-01"))
                .andExpect(jsonPath("$.details.dateOfExpiry").value("2029-01-07"))
                .andExpect(jsonPath("$.fieldChecks.documentNumber").value(true))
                .andExpect(jsonPath("$.mrz.line2").value(LINE_2));
    }

    @Test
    @DisplayName("returns 200 with PARTIAL when a check digit does not reconcile")
    void returnsPartialOnCheckDigitFailure() throws Exception {
        String tampered = "B9402032<8IND1707018M2901075<<<<<<<<<<<<<<08";

        mockMvc.perform(post("/api/passport/parse")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(null, LINE_1, tampered)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PARTIAL"))
                .andExpect(jsonPath("$.fieldChecks.documentNumber").value(false));
    }

    @Test
    @DisplayName("returns 422 when the text holds no machine-readable zone")
    void returnsUnprocessableWhenNoZoneFound() throws Exception {
        mockMvc.perform(post("/api/passport/parse")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("REPUBLIC OF INDIA", null, null)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.warnings").isNotEmpty());
    }

    @Test
    @DisplayName("returns 400 when the request carries nothing to parse")
    void returnsBadRequestForEmptyPayload() throws Exception {
        mockMvc.perform(post("/api/passport/parse")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("rejects an oversized payload rather than parsing it")
    void rejectsOversizedPayload() throws Exception {
        String oversized = "A".repeat(20_001);

        mockMvc.perform(post("/api/passport/parse")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(oversized, null, null)))
                .andExpect(status().isBadRequest());
    }

    private static String body(String rawText, String line1, String line2) {
        return """
                {"rawText": %s, "mrzLine1": %s, "mrzLine2": %s}
                """.formatted(json(rawText), json(line1), json(line2));
    }

    private static String json(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }
}
