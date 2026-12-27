package com.test.coupen.agency;

import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentGroupRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.model.AgentStatus;
import com.test.coupen.agency.service.AgencySettingsService;
import com.test.coupen.agency.service.AgentAccountService;
import com.test.coupen.agency.service.AgentCouponService;
import com.test.coupen.agency.service.AgentEnquiryService;
import com.test.coupen.agency.service.AgentFareService;
import com.test.coupen.agency.service.AgentMailService;
import com.test.coupen.agency.web.AdminAgencyController;
import com.test.coupen.agency.web.AgentController;
import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.repository.UserRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.RequestLimiter;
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
import org.springframework.transaction.PlatformTransactionManager;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Who gets past the door of the agent and admin agency endpoints. The access rules themselves are real here. */
@WebMvcTest(controllers = {AgentController.class, AdminAgencyController.class})
@Import({AdminAccessService.class, AgentAccountService.class})
@TestPropertySource(properties = "app.admin.emails=owner@example.com")
class AgencyEndpointsTest {

    private static final String SEARCH = "{\"from\":\"a\",\"to\":\"b\",\"date\":\"2027-01-20\",\"adults\":1,\"children\":0}";
    private static final String BOOKING = "{\"requestId\":\"6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10\"}";
    private static final String COUPON = "{\"code\":\"AG5\",\"agentId\":1,\"service\":\"FLIGHT\",\"percentage\":true,\"value\":5,"
            + "\"startDate\":\"2027-01-01\",\"endDate\":\"2027-01-31\"}";
    private static final String SETTINGS = "{\"maxFlightPercent\":5,\"maxHotelPercent\":5,\"maxPackagePercent\":10,"
            + "\"fareMinutes\":30,\"enquiryHours\":24}";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private LoginSessionService loginSessionService;
    @MockitoBean private AgentRepository agentRepository;
    @MockitoBean private AgentGroupRepository groupRepository;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private AgentMailService mailService;
    @MockitoBean private PlatformTransactionManager transactionManager;
    @MockitoBean private AgentCouponService couponService;
    @MockitoBean private AgentEnquiryService enquiryService;
    @MockitoBean private AgentFareService fareService;
    @MockitoBean private AgencySettingsService settingsService;
    @MockitoBean private RequestLimiter requestLimiter;

    @BeforeEach
    void setUp() {
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        for (String who : List.of("owner", "traveller", "pending", "rejected", "blocked", "approved")) {
            doReturn(who + "@example.com").when(loginSessionService).requireEmail("Bearer " + who);
        }
        for (AgentStatus status : AgentStatus.values()) {
            AgentEntity agent = new AgentEntity();
            agent.setId(1L);
            agent.setStatus(status);
            when(agentRepository.findByEmail(status.name().toLowerCase() + "@example.com")).thenReturn(Optional.of(agent));
        }
        when(requestLimiter.allow(any(), any(), anyInt(), any())).thenReturn(true);
    }

    private void expect(String method, String path, String body, String who, int expected) throws Exception {
        var call = request(HttpMethod.valueOf(method), path).contentType(MediaType.APPLICATION_JSON).content(body);
        mockMvc.perform(who == null ? call : call.header("Authorization", "Bearer " + who)).andExpect(status().is(expected));
    }

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', textBlock = """
            POST | /agent/flights/search | SEARCH
            GET  | /agent/coupons        | {}
            GET  | /agent/enquiries      | {}
            POST | /agent/enquiries      | BOOKING
            POST | /agent/enquiries/1/cancel | {}
            GET  | /agent/enquiries/1/ticket | {}
            """)
    @DisplayName("only an approved agent reaches agent prices, whatever session they already have")
    void agentEndpoints(String method, String path, String body) throws Exception {
        String json = body.equals("SEARCH") ? SEARCH : body.equals("BOOKING") ? BOOKING : body;
        expect(method, path, json, null, 401);
        for (String who : List.of("traveller", "pending", "rejected", "blocked", "owner")) {
            expect(method, path, json, who, 403);
        }
        verifyNoInteractions(couponService, enquiryService, fareService);
        expect(method, path, json, "approved", 200);
    }

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', textBlock = """
            GET  | /admin/agents                      | {}
            GET  | /admin/agents/1                    | {}
            PUT  | /admin/agents/1                    | {"decision":"APPROVE"}
            GET  | /admin/agent-groups                | {}
            POST | /admin/agent-groups                | {"name":"Gold","agentIds":[]}
            PUT  | /admin/agent-groups/1              | {"name":"Gold","agentIds":[]}
            GET  | /admin/agent-coupons               | {}
            POST | /admin/agent-coupons               | COUPON
            PUT  | /admin/agent-coupons/1             | {"active":true}
            GET  | /admin/agent-enquiries             | {}
            PUT  | /admin/agent-enquiries/1/confirm   | {}
            PUT  | /admin/agent-enquiries/1/issue     | {}
            PUT  | /admin/agent-enquiries/1/cancel    | {}
            GET  | /admin/agent-enquiries/1/ticket    | {}
            GET  | /admin/agent-totals                | {}
            GET  | /admin/agency-settings             | {}
            PUT  | /admin/agency-settings             | SETTINGS
            """)
    @DisplayName("agents cannot approve themselves, make coupons or see profit")
    void adminEndpoints(String method, String path, String body) throws Exception {
        String json = body.equals("COUPON") ? COUPON : body.equals("SETTINGS") ? SETTINGS : body;
        expect(method, path, json, null, 401);
        for (String who : List.of("traveller", "pending", "blocked", "approved")) {
            expect(method, path, json, who, 403);
        }
        verifyNoInteractions(couponService, enquiryService, settingsService, groupRepository);
    }

    @Test
    @DisplayName("only the admin can add a ticket to a booking")
    void saveTicket_adminOnly() throws Exception {
        byte[] pdf = "%PDF-1.7".getBytes();
        for (String who : List.of("traveller", "blocked", "approved")) {
            mockMvc.perform(post("/admin/agent-enquiries/1/ticket").contentType(MediaType.APPLICATION_PDF).content(pdf)
                    .header("Authorization", "Bearer " + who)).andExpect(status().isForbidden());
        }
        verifyNoInteractions(enquiryService);
        mockMvc.perform(post("/admin/agent-enquiries/1/ticket").contentType(MediaType.APPLICATION_PDF).content(pdf)
                .header("Authorization", "Bearer owner")).andExpect(status().isOk());
        verify(enquiryService).saveTicket(1L, pdf);
    }

    @Test
    @DisplayName("agent prices are never cached")
    void noStore() throws Exception {
        mockMvc.perform(post("/agent/flights/search").contentType(MediaType.APPLICATION_JSON).content(SEARCH)
                .header("Authorization", "Bearer approved")).andExpect(header().string("Cache-Control", "no-store"));
        mockMvc.perform(get("/agent/coupons").header("Authorization", "Bearer approved"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test
    void me_showsTheStatusToSomeoneWaiting() throws Exception {
        mockMvc.perform(get("/agent/me").header("Authorization", "Bearer pending"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"));
        mockMvc.perform(get("/agent/me").header("Authorization", "Bearer traveller")).andExpect(status().isNotFound());
        mockMvc.perform(get("/agent/me")).andExpect(status().isUnauthorized());
    }
}
