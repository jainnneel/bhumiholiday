package com.test.coupen.resources;

import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.CoupenService;
import com.test.coupen.service.EmailService;
import com.test.coupen.service.FlightOfferService;
import com.test.coupen.service.FlightService;
import com.test.coupen.service.LeadService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.PdfGeneratorService;
import com.test.coupen.service.SiteSettingsService;
import com.test.coupen.repository.TicketRepository;
import com.test.coupen.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Every endpoint that only an admin may use, tried by a visitor and by an ordinary customer. */
@WebMvcTest(controllers = {AdminLeadController.class, SiteSettingsController.class, CoupenController.class,
        FlightOfferController.class, TicketController.class})
@Import(AdminAccessService.class)
@TestPropertySource(properties = "app.admin.emails=owner@example.com")
class AdminOnlyEndpointsTest {

    private static final String CUSTOMER = "Bearer customer";
    private static final String ADMIN = "Bearer admin";
    private static final String COUPON = "{\"coupenCode\":\"X\",\"discountType\":\"FLAT\",\"fixPercentage\":99,\"minAmount\":0,\"maxDiscount\":5000}";
    private static final String OFFER = "{\"title\":\"t\",\"airline\":\"a\",\"offerType\":\"NONE\"}";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private LoginSessionService loginSessionService;
    @MockitoBean private LeadService leadService;
    @MockitoBean private SiteSettingsService siteSettingsService;
    @MockitoBean private CoupenService coupenService;
    @MockitoBean private FlightService flightService;
    @MockitoBean private FlightOfferService flightOfferService;
    @MockitoBean private PdfGeneratorService pdfGeneratorService;
    @MockitoBean private EmailService emailService;
    @MockitoBean private TicketRepository ticketRepository;
    @MockitoBean private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        doReturn("asha@example.com").when(loginSessionService).requireEmail(CUSTOMER);
        doReturn("owner@example.com").when(loginSessionService).requireEmail(ADMIN);
    }

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
            GET    | /admin/me             | {}
            GET    | /admin/leads          | {}
            GET    | /admin/leads/export   | {}
            PUT    | /admin/leads/1        | {"status":"LOST"}
            GET    | /admin/leads/1/billing | {}
            DELETE | /admin/leads/1        | {}
            PUT    | /admin/settings       | {"replyMinutes":30,"holidays":[],"trainsEnabled":true}
            GET    | /coupen               | {}
            GET    | /coupen/1             | {}
            POST   | /coupen               | COUPON
            PUT    | /coupen/1             | COUPON
            DELETE | /coupen/1             | {}
            DELETE | /api/flight-offers/1  | {}
            PATCH  | /api/flight-offers/1/toggle | {}
            POST   | /api/ticket/download  | {"pnr":"FAKE01"}
            POST   | /api/ticket/email     | {"pnr":"FAKE01"}
            """)
    void visitorsAndCustomersAreRefused(String method, String path, String body) throws Exception {
        String json = body.equals("COUPON") ? COUPON : body;
        mockMvc.perform(request(HttpMethod.valueOf(method), path).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(request(HttpMethod.valueOf(method), path).contentType(MediaType.APPLICATION_JSON).content(json)
                        .header("Authorization", CUSTOMER))
                .andExpect(status().isForbidden());

        verifyNoInteractions(leadService, siteSettingsService, coupenService, flightOfferService, pdfGeneratorService,
                emailService, ticketRepository);
    }

    @Test
    void admin_canDeleteALead() throws Exception {
        mockMvc.perform(delete("/admin/leads/7").header("Authorization", ADMIN)).andExpect(status().isNoContent());

        verify(leadService).delete(7L);
    }

    @Test
    @DisplayName("the admin gets through")
    void admin_isAllowed() throws Exception {
        when(coupenService.getCoupens()).thenReturn(List.of());
        for (String path : List.of("/admin/me", "/admin/leads", "/coupen", "/coupen/1")) {
            mockMvc.perform(get(path).header("Authorization", ADMIN)).andExpect(status().isOk());
        }
    }
}
