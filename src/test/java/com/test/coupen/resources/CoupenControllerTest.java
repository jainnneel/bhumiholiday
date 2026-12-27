package com.test.coupen.resources;

import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.CoupenService;
import com.test.coupen.service.FlightService;
import com.test.coupen.service.LoginSessionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Covers who may use a coupon, and the HTTP contract of the coupon check the search form calls. */
@WebMvcTest(controllers = CoupenController.class)
class CoupenControllerTest {

    private static final String SIGNED_IN = "Bearer good-token";
    private static final String EMAIL = "asha@example.com";
    private static final String SEARCH = "/find/{from}/{to}/{date}/1/0/0/{coupon}";
    private static final String FROM = "Ahmedabad, IN - Sardar Vallabh Bhai Patel (AMD)";
    private static final String TO = "Mumbai, IN - Chatrapati Shivaji Airport (BOM)";
    private static final String DATE = LocalDate.now().plusDays(30).toString();

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CoupenService coupenService;

    @MockitoBean
    private FlightService flightService;

    @MockitoBean
    private LoginSessionService loginSessionService;

    @MockitoBean
    private AdminAccessService adminAccessService;

    @BeforeEach
    void setUp() {
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        doReturn(EMAIL).when(loginSessionService).requireEmail(SIGNED_IN);
    }

    @Test
    @DisplayName("a guest can search without a coupon")
    void searchWithoutCoupon_needsNoLogin() throws Exception {
        mockMvc.perform(get(SEARCH, FROM, TO, DATE, "null")).andExpect(status().isOk());

        verify(flightService).getData(anyString(), anyString(), eq(FROM), eq(TO), eq(DATE), eq(1), eq(0), eq(0), eq("null"));
        verifyNoInteractions(loginSessionService);
    }

    @Test
    @DisplayName("a guest cannot search with a coupon, and the supplier is not called")
    void searchWithCoupon_guest_is401() throws Exception {
        mockMvc.perform(get(SEARCH, FROM, TO, DATE, "BHX3K9A")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(SEARCH, FROM, TO, DATE, "BHX3K9A").header("Authorization", "Bearer expired"))
                .andExpect(status().isUnauthorized());

        verify(flightService, never()).getData(anyString(), anyString(), anyString(), anyString(), anyString(),
                anyInt(), anyInt(), anyInt(), anyString());
    }

    @Test
    @DisplayName("a signed-in customer can search with a coupon")
    void searchWithCoupon_signedIn_isOk() throws Exception {
        when(coupenService.isUsableBy(EMAIL, "BHX3K9A")).thenReturn(true);

        mockMvc.perform(get(SEARCH, FROM, TO, DATE, "BHX3K9A").header("Authorization", SIGNED_IN))
                .andExpect(status().isOk());

        verify(flightService).getData(anyString(), anyString(), eq(FROM), eq(TO), eq(DATE), eq(1), eq(0), eq(0), eq("BHX3K9A"));
    }

    @Test
    @DisplayName("another customer's personal coupon is refused, and the supplier is not called")
    void searchWithCoupon_ofSomeoneElse_is400() throws Exception {
        mockMvc.perform(get(SEARCH, FROM, TO, DATE, "BHGAJ50").header("Authorization", SIGNED_IN))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("{\"error\":\"Coupon code is not valid.\"}"));

        verifyNoInteractions(flightService);
    }

    @Test
    @DisplayName("a guest cannot find out whether a code exists")
    void validate_guest_is401() throws Exception {
        mockMvc.perform(get("/coupen/validate").param("code", "BHX3K9A")).andExpect(status().isUnauthorized());

        verifyNoInteractions(coupenService);
    }

    @Test
    @DisplayName("a usable code answers valid: true and nothing else about the coupon")
    void validCode() throws Exception {
        when(coupenService.isUsableBy(EMAIL, "BHX3K9A")).thenReturn(true);

        mockMvc.perform(get("/coupen/validate").param("code", "BHX3K9A")
                        .header("Authorization", SIGNED_IN).header("Origin", "https://www.bhumiholidays.in"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "*"))
                .andExpect(content().json("{\"valid\":true}", JsonCompareMode.STRICT));

        // "/coupen/validate" must not be read as "/coupen/{id}".
        verify(coupenService, never()).getCoupen(anyLong());
    }

    @Test
    @DisplayName("an unknown code is a normal answer, not an error")
    void unknownCode() throws Exception {
        when(coupenService.isUsableBy(EMAIL, "50% OFF/NOW")).thenReturn(false);

        mockMvc.perform(get("/coupen/validate").param("code", "50% OFF/NOW").header("Authorization", SIGNED_IN))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":false}", JsonCompareMode.STRICT));
    }

    @Test
    @DisplayName("a request without a code is a 400")
    void missingCode() throws Exception {
        mockMvc.perform(get("/coupen/validate").header("Authorization", SIGNED_IN))
                .andExpect(status().isBadRequest());
    }
}
