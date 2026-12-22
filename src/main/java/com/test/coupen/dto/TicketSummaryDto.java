package com.test.coupen.dto;

import com.test.coupen.entity.TicketEntity;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

@Data
@AllArgsConstructor
public class TicketSummaryDto {
    private Long id;
    private String pnr;
    private String flightName;
    private String route;

    /**
     * When the ticket was made, sent with its UTC offset (e.g. {@code 2026-12-19T18:24:00Z}) so the
     * browser shows it in the customer's own time. Without the offset the browser read the stored
     * UTC time as local time, and Indian customers saw tickets 5½ hours early.
     */
    private OffsetDateTime ticketGeneratedAt;

    public static TicketSummaryDto from(TicketEntity ticket) {
        return new TicketSummaryDto(ticket.getId(), ticket.getPnr(), ticket.getFlightName(), ticket.getRoute(),
                storedUtcToOffset(ticket.getTicketGeneratedAt()));
    }

    /** {@code tickets.ticket_generated_at} has no zone and holds UTC (see TicketController#saveTicket). */
    static OffsetDateTime storedUtcToOffset(LocalDateTime storedUtc) {
        return storedUtc == null ? null : storedUtc.truncatedTo(ChronoUnit.SECONDS).atOffset(ZoneOffset.UTC);
    }
}
