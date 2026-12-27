package com.test.coupen.resources;

import com.test.coupen.CorsConfig;
import com.test.coupen.dto.LeadRequest;
import com.test.coupen.entity.LeadSource;
import com.test.coupen.service.LeadService;
import com.test.coupen.service.RequestLimiter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = LeadController.class)
@Import(CorsConfig.class)
class LeadControllerTest {

    private static final String LEAD = """
            {"requestId":"6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10","source":"HOMEPAGE","hasQuote":true,"from":"Ahmedabad",
             "to":"Vietnam","travelMonth":"2027-03","quotedPrice":185000,"name":"Asha","phone":"9876543210",
             "consent":true,"consentText":"You can contact me.","tripReference":""}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LeadService leadService;

    @MockitoBean
    private RequestLimiter requestLimiter;

    @BeforeEach
    void setUp() {
        when(requestLimiter.allow(any(), any(), anyInt(), any())).thenReturn(true);
        when(leadService.create(any())).thenReturn("ENQ-10234");
    }

    @Test
    @DisplayName("needs no sign-in, works from the website's address, and answers with the number only")
    void create() throws Exception {
        mockMvc.perform(post("/leads").contentType(MediaType.APPLICATION_JSON).content(LEAD)
                        .header("Origin", "https://www.bhumiholidays.in"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Access-Control-Allow-Origin", "*"))
                .andExpect(content().json("{\"enquiryNumber\":\"ENQ-10234\"}", JsonCompareMode.STRICT));

        ArgumentCaptor<LeadRequest> sent = ArgumentCaptor.forClass(LeadRequest.class);
        verify(leadService).create(sent.capture());
        assertEquals(LeadSource.HOMEPAGE, sent.getValue().source());
        assertEquals(new BigDecimal("185000"), sent.getValue().quotedPrice());
    }

    @Test
    @DisplayName("a retry of a saved enquiry gets the same number and does not count towards the limit")
    void retry() throws Exception {
        when(leadService.findNumber("6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10")).thenReturn(Optional.of("ENQ-10200"));

        mockMvc.perform(post("/leads").contentType(MediaType.APPLICATION_JSON).content(LEAD))
                .andExpect(status().isOk()).andExpect(content().json("{\"enquiryNumber\":\"ENQ-10200\"}"));
        verify(leadService, never()).create(any());
        verify(requestLimiter, never()).allow(any(), any(), anyInt(), any());
    }

    @Test
    void tooMany_is429() throws Exception {
        when(requestLimiter.allow(any(), any(), anyInt(), any())).thenReturn(false);

        mockMvc.perform(post("/leads").contentType(MediaType.APPLICATION_JSON).content(LEAD))
                .andExpect(status().isTooManyRequests());
        verify(leadService, never()).create(any());
    }

    @ParameterizedTest(name = "{2}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
            "consent":true                      | "consent":false                  | no consent
            "tripReference":""                  | "tripReference":"http://spam"    | hidden field filled in
            "name":"Asha"                       | "name":" "                       | no name
            "quotedPrice":185000                | "quotedPrice":-5                 | negative price
            "travelMonth":"2027-03"             | "travelMonth":"2027-13"          | month 13
            "source":"HOMEPAGE"                 | "source":"ELSEWHERE"             | unknown form
            6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10 | 1                               | no request id
            """)
    void refused(String good, String bad, String why) throws Exception {
        mockMvc.perform(post("/leads").contentType(MediaType.APPLICATION_JSON).content(LEAD.replace(good, bad)))
                .andExpect(status().isBadRequest());
        verify(leadService, never()).create(any());
    }
}
