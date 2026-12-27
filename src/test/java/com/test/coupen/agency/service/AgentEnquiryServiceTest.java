package com.test.coupen.agency.service;

import com.test.coupen.agency.dto.AgencySettingsDto;
import com.test.coupen.agency.dto.AgentBookingRequest;
import com.test.coupen.agency.dto.IssueRequest;
import com.test.coupen.agency.model.AgentCouponRepository;
import com.test.coupen.agency.model.AgentEnquiryEntity;
import com.test.coupen.agency.model.AgentEnquiryRepository;
import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.agency.model.AgentPriceChangeRepository;
import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.agency.model.AgentTicketEntity;
import com.test.coupen.agency.model.AgentTicketRepository;
import com.test.coupen.agency.model.CouponState;
import com.test.coupen.agency.model.EnquiryStatus;
import com.test.coupen.agency.model.ServiceType;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.transaction.PlatformTransactionManager;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AgentEnquiryServiceTest {

    private static final String REQUEST_ID = "6f1c2b7e-0d7b-4b0e-9a55-3f0f3c1f2a10";
    private static final String FARE = "0123456789abcdef0123456789abcdef-0";
    private static final byte[] PDF = "%PDF-1.7 ticket".getBytes();

    @Mock private AgentEnquiryRepository enquiryRepository;
    @Mock private AgentCouponRepository couponRepository;
    @Mock private AgentPriceChangeRepository priceChangeRepository;
    @Mock private AgentTicketRepository ticketRepository;
    @Mock private AgentRepository agentRepository;
    @Mock private AgentCouponService couponService;
    @Mock private AgentFareService fareService;
    @Mock private AgencySettingsService settingsService;
    @Mock private PlatformTransactionManager transactionManager;

    @InjectMocks
    private AgentEnquiryService service;

    private final AgentEntity agent = new AgentEntity();
    private final AgentEnquiryEntity enquiry = new AgentEnquiryEntity();

    @BeforeEach
    void setUp() {
        agent.setId(1L);
        enquiry.setId(2L);
        enquiry.setAgentId(1L);
        enquiry.setService(ServiceType.FLIGHT);
        enquiry.setFinalPrice(new BigDecimal("3652"));
        enquiry.setCouponState(CouponState.RESERVED);
        when(enquiryRepository.findForChange(2L)).thenReturn(Optional.of(enquiry));
        when(enquiryRepository.findById(2L)).thenReturn(Optional.of(enquiry));
        when(enquiryRepository.saveAndFlush(any())).thenAnswer(call -> {
            AgentEnquiryEntity saved = call.getArgument(0);
            saved.setId(2L);
            return saved;
        });
        when(agentRepository.findAllById(any())).thenReturn(List.of(agent));
        when(settingsService.get()).thenReturn(new AgencySettingsDto(new BigDecimal("5"), new BigDecimal("5"), new BigDecimal("10"), null, 30, 24));
        when(fareService.recall(1L, FARE)).thenReturn(new RememberedFare("Ahmedabad to Goa", "IndiGo", 2,
                new BigDecimal("7000"), BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("7000"), null, null));
    }

    private AgentBookingRequest booking(List<String> names) {
        return new AgentBookingRequest(REQUEST_ID, FARE, null, null, null, null, names);
    }

    @Test
    @DisplayName("a flight needs the name of every passenger")
    void create_needsEveryName() {
        for (List<String> names : Arrays.<List<String>>asList(null, List.of(), List.of("Asha Patel"), List.of("Asha Patel", "123"),
                List.of("Asha Patel", " "), List.of("A B", "C D", "E F"))) {
            assertThrows(IllegalArgumentException.class, () -> service.create(agent, booking(names)));
        }
        verify(enquiryRepository, never()).saveAndFlush(any());

        assertEquals(List.of("Asha Patel", "श्री शर्मा"), service.create(agent, booking(List.of(" Asha  Patel\n", "श्री शर्मा"))).passengerNames());
    }

    @Test
    void cancelByAgent_waitingRequest_freesTheCoupon() {
        assertEquals(EnquiryStatus.CANCELLED, service.cancelByAgent(1L, 2L).status());
        assertEquals(CouponState.RELEASED, enquiry.getCouponState());
    }

    @Test
    void cancelByAgent_someoneElsesOrConfirmed_isRefused() {
        assertThrows(EntityNotFoundException.class, () -> service.cancelByAgent(7L, 2L));
        enquiry.setStatus(EnquiryStatus.CONFIRMED);
        assertThrows(AgencyConflictException.class, () -> service.cancelByAgent(1L, 2L));
        assertEquals(CouponState.RESERVED, enquiry.getCouponState());
    }

    @Test
    @DisplayName("a flight is issued with its PNR, which can be corrected later")
    void issue_flight_needsAPnr() {
        assertThrows(IllegalArgumentException.class, () -> service.issue(2L, new IssueRequest(null, null, false)));
        assertThrows(IllegalArgumentException.class, () -> service.issue(2L, new IssueRequest("<b>", null, false)));

        assertEquals("ABC123", service.issue(2L, new IssueRequest(" abc123 ", null, false)).enquiry().pnr());
        assertEquals(EnquiryStatus.ISSUED, enquiry.getStatus());
        assertEquals("ABC123, DEF456", service.issue(2L, new IssueRequest("ABC123, def456", null, false)).enquiry().pnr());
        assertEquals("ABC123, DEF456", service.issue(2L, new IssueRequest(null, new BigDecimal("3000"), false)).enquiry().pnr());
    }

    @Test
    void issue_hotel_needsNoPnr() {
        enquiry.setService(ServiceType.HOTEL);
        service.issue(2L, new IssueRequest(null, null, false));
        assertEquals(EnquiryStatus.ISSUED, enquiry.getStatus());
    }

    @Test
    void saveTicket_onlyAPdfOfAnIssuedBooking() {
        assertThrows(AgencyConflictException.class, () -> service.saveTicket(2L, PDF));
        enquiry.setStatus(EnquiryStatus.ISSUED);
        assertThrows(IllegalArgumentException.class, () -> service.saveTicket(2L, "MZ program".getBytes()));
        assertThrows(IllegalArgumentException.class, () -> service.saveTicket(2L, new byte[0]));
        verify(ticketRepository, never()).save(any());

        service.saveTicket(2L, PDF);
        verify(ticketRepository).save(any());
    }

    @Test
    void ticketForAgent_onlyTheirOwnIssuedBooking() {
        AgentTicketEntity ticket = new AgentTicketEntity();
        ticket.setPdf(PDF);
        ticket.setSavedAt(Instant.now());
        when(ticketRepository.findById(2L)).thenReturn(Optional.of(ticket));

        assertThrows(EntityNotFoundException.class, () -> service.ticketForAgent(1L, 2L));
        enquiry.setStatus(EnquiryStatus.ISSUED);
        assertThrows(EntityNotFoundException.class, () -> service.ticketForAgent(7L, 2L));
        assertArrayEquals(PDF, service.ticketForAgent(1L, 2L));
    }
}
