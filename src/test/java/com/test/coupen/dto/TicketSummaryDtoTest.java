package com.test.coupen.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.test.coupen.entity.TicketEntity;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TicketSummaryDtoTest {

    @Test
    void from_storedUtcTime_isSentWithUtcOffset() {
        TicketEntity ticket = ticket(LocalDateTime.of(2026, 12, 19, 18, 24, 7, 123_456_000));

        TicketSummaryDto dto = TicketSummaryDto.from(ticket);

        assertEquals(OffsetDateTime.of(2026, 12, 19, 18, 24, 7, 0, ZoneOffset.UTC), dto.getTicketGeneratedAt());
        assertEquals(42L, dto.getId());
        assertEquals("TEST01", dto.getPnr());
        assertEquals("Akasa Air", dto.getFlightName());
        assertEquals("AMD → BOM", dto.getRoute());
    }

    @Test
    void from_missingTime_staysNull() {
        assertNull(TicketSummaryDto.from(ticket(null)).getTicketGeneratedAt());
    }

    @Test
    void json_ticketTime_endsInZ_soBrowsersReadItAsUtc() throws Exception {
        // Spring Boot's default ObjectMapper: java.time support, dates as ISO strings.
        ObjectMapper mapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

        String json = mapper.writeValueAsString(TicketSummaryDto.from(ticket(LocalDateTime.of(2026, 12, 19, 18, 24))));

        assertTrue(json.contains("\"ticketGeneratedAt\":\"2026-12-19T18:24:00Z\""), json);
    }

    private static TicketEntity ticket(LocalDateTime generatedAt) {
        TicketEntity ticket = new TicketEntity();
        ticket.setId(42L);
        ticket.setPnr("TEST01");
        ticket.setFlightName("Akasa Air");
        ticket.setRoute("AMD → BOM");
        ticket.setTicketGeneratedAt(generatedAt);
        return ticket;
    }
}
