package com.test.coupen.resources;

import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.entity.TicketEntity;
import com.test.coupen.repository.TicketRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.EmailService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.PdfGeneratorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Covers who can make, list and download tickets. */
@WebMvcTest(controllers = TicketController.class)
class TicketControllerTest {

    private static final String SIGNED_IN = "Bearer good-token";
    private static final String EMAIL = "asha@example.com";
    private static final byte[] PDF = "%PDF-test".getBytes();
    private static final String TICKET = """
            {"flightName":"IndiGo","flightLabel":"IndiGo (6E-123)","route":"AMD → BOM","date":"24/12/2026",
             "time":"07:40","arrivalTime":"08:55","fromCity":"Ahmedabad, IN - Sardar Vallabh Bhai Patel (AMD)",
             "toCity":"Mumbai, IN - Chatrapati Shivaji Airport (BOM)","email":"asha@example.com","pnr":"TEST01"}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PdfGeneratorService pdfGeneratorService;

    @MockitoBean
    private EmailService emailService;

    @MockitoBean
    private TicketRepository ticketRepository;

    @MockitoBean
    private LoginSessionService loginSessionService;

    @MockitoBean
    private AdminAccessService adminAccessService;

    @BeforeEach
    void setUp() {
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        doReturn(EMAIL).when(loginSessionService).requireEmail(SIGNED_IN);
        when(adminAccessService.requireAdmin(any())).thenThrow(new LoginRequiredException());
        doReturn(EMAIL).when(adminAccessService).requireAdmin(SIGNED_IN);
    }

    @Test
    @DisplayName("without a sign-in, no ticket is made, emailed, listed or downloaded")
    void guest_isRefusedEverywhere() throws Exception {
        mockMvc.perform(post("/api/ticket/download").contentType(MediaType.APPLICATION_JSON).content(TICKET))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/ticket/email").contentType(MediaType.APPLICATION_JSON).content(TICKET))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/ticket/user").param("email", EMAIL).header("X-User-Email", EMAIL)
                        .header("Origin", "https://www.bhumiholidays.in"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", "*"))
                .andExpect(jsonPath("$.error").value("Please sign in again."));
        mockMvc.perform(get("/api/ticket/7/pdf")).andExpect(status().isUnauthorized());

        verifyNoInteractions(ticketRepository, pdfGeneratorService, emailService);
    }

    @Test
    void download_admin_returnsThePdfAndSavesTheTrip() throws Exception {
        when(pdfGeneratorService.generateTicketPdf(any(), any())).thenReturn(PDF);

        mockMvc.perform(post("/api/ticket/download").header("Authorization", SIGNED_IN)
                        .contentType(MediaType.APPLICATION_JSON).content(TICKET))
                .andExpect(status().isOk())
                .andExpect(content().bytes(PDF));

        ArgumentCaptor<TicketEntity> saved = ArgumentCaptor.forClass(TicketEntity.class);
        verify(ticketRepository).save(saved.capture());
        assertEquals(LocalDate.of(2026, 12, 24), saved.getValue().getTravelDate());
        assertEquals("07:40", saved.getValue().getDepartureTime());
        assertEquals("08:55", saved.getValue().getArrivalTime());
        assertEquals("Ahmedabad", saved.getValue().getFromCity());
        assertEquals("Mumbai", saved.getValue().getToCity());
        assertEquals("IndiGo (6E-123)", saved.getValue().getFlightLabel());
    }

    @Test
    @DisplayName("the list belongs to the signed-in customer, whatever email the request names")
    void userTickets_ignoresTheEmailParameter() throws Exception {
        TicketEntity ticket = ticket(EMAIL);
        ticket.setTravelDate(LocalDate.of(2026, 12, 24));
        when(ticketRepository.findByEmailIgnoreCaseOrderByTicketGeneratedAtDesc(EMAIL)).thenReturn(List.of(ticket));

        mockMvc.perform(get("/api/ticket/user").param("email", "someone.else@example.com")
                        .header("Authorization", SIGNED_IN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].pnr").value("TEST01"))
                .andExpect(jsonPath("$[0].travelDate").value("2026-12-24"));
    }

    @Test
    void downloadById_ownTicket_returnsThePdf() throws Exception {
        when(ticketRepository.findById(7L)).thenReturn(Optional.of(ticket("Asha@Example.com")));

        mockMvc.perform(get("/api/ticket/7/pdf").header("Authorization", SIGNED_IN))
                .andExpect(status().isOk())
                .andExpect(content().bytes(PDF));
    }

    @Test
    @DisplayName("someone else's ticket looks the same as one that does not exist")
    void downloadById_otherCustomersTicket_isNotFound() throws Exception {
        when(ticketRepository.findById(7L)).thenReturn(Optional.of(ticket("someone.else@example.com")));
        when(ticketRepository.findById(8L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/ticket/7/pdf").header("Authorization", SIGNED_IN)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/ticket/8/pdf").header("Authorization", SIGNED_IN)).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "31/02/2026", "24122026", "tomorrow"})
    void parseTravelDate_unreadable_isNullSoTheTicketIsStillMade(String date) {
        assertNull(TicketController.parseTravelDate(date));
    }

    @Test
    void cityName_dropsTheCountryAndAirport() {
        assertEquals("Mumbai", TicketController.cityName("Mumbai, IN - Chatrapati Shivaji Airport (BOM)"));
        assertEquals("Mumbai", TicketController.cityName("Mumbai"));
        assertNull(TicketController.cityName(null));
    }

    private static TicketEntity ticket(String email) {
        TicketEntity ticket = new TicketEntity();
        ticket.setId(7L);
        ticket.setPnr("TEST01");
        ticket.setEmail(email);
        ticket.setPdfBlob(PDF);
        return ticket;
    }
}
