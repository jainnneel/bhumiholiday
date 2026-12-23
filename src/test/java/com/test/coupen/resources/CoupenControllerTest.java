package com.test.coupen.resources;

import com.test.coupen.service.CoupenService;
import com.test.coupen.service.FlightService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Covers the HTTP contract of the coupon check the search form calls. */
@WebMvcTest(controllers = CoupenController.class)
class CoupenControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CoupenService coupenService;

    @MockitoBean
    private FlightService flightService;

    @Test
    @DisplayName("a usable code answers valid: true and nothing else about the coupon")
    void validCode() throws Exception {
        when(coupenService.isValidCoupenCode("BHX3K9A")).thenReturn(true);

        mockMvc.perform(get("/coupen/validate").param("code", "BHX3K9A").header("Origin", "https://www.bhumiholidays.in"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "*"))
                .andExpect(content().json("{\"valid\":true}", JsonCompareMode.STRICT));

        // "/coupen/validate" must not be read as "/coupen/{id}".
        verify(coupenService, never()).getCoupen(anyLong());
    }

    @Test
    @DisplayName("an unknown code is a normal answer, not an error")
    void unknownCode() throws Exception {
        when(coupenService.isValidCoupenCode("50% OFF/NOW")).thenReturn(false);

        mockMvc.perform(get("/coupen/validate").param("code", "50% OFF/NOW"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":false}", JsonCompareMode.STRICT));
    }

    @Test
    @DisplayName("a request without a code is a 400")
    void missingCode() throws Exception {
        mockMvc.perform(get("/coupen/validate")).andExpect(status().isBadRequest());
    }
}
