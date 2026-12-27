package com.test.coupen.resources;

import com.test.coupen.TicketRequestDto;
import com.test.coupen.dto.TicketSummaryDto;
import com.test.coupen.entity.TicketEntity;
import com.test.coupen.repository.TicketRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.EmailService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.PdfGeneratorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Only an admin can make a ticket: it carries our name, and the PNR and price are typed in.
 * Customers can list and download their own.
 */
@RestController
@RequestMapping("/api/ticket")
@CrossOrigin(origins = "*")
public class TicketController {

    /** The date as the flight search shows it: "24/12/2026". */
    private static final DateTimeFormatter TICKET_DATE =
            DateTimeFormatter.ofPattern("dd/MM/uuuu").withResolverStyle(ResolverStyle.STRICT);

    @Autowired
    private PdfGeneratorService pdfGeneratorService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private LoginSessionService loginSessionService;

    @Autowired
    private AdminAccessService adminAccessService;

    @PostMapping("/email")
    public ResponseEntity<String> emailTicket(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody TicketRequestDto request) {
        adminAccessService.requireAdmin(authorization);
        try {
            String pnr = request.getPnr();
            byte[] pdfBytes = pdfGeneratorService.generateTicketPdf(request, pnr);

            saveTicket(request, pnr, pdfBytes);
            emailService.sendTicketEmail(request.getEmail(), pdfBytes, request, pnr);

            return ResponseEntity.ok("{\"message\": \"Email sent successfully\"}");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("{\"error\": \"Failed to process ticket email\"}");
        }
    }

    @PostMapping("/download")
    public ResponseEntity<byte[]> downloadTicket(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody TicketRequestDto request) {
        adminAccessService.requireAdmin(authorization);
        try {
            String pnr = request.getPnr();
            byte[] pdfBytes = pdfGeneratorService.generateTicketPdf(request, pnr);

            saveTicket(request, pnr, pdfBytes);

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=E-Ticket_" + pnr + ".pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdfBytes);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/user")
    public ResponseEntity<List<TicketSummaryDto>> getUserTickets(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        // From the session, not from the ?email= older pages still send.
        String email = loginSessionService.requireEmail(authorization);
        List<TicketEntity> tickets = ticketRepository.findByEmailIgnoreCaseOrderByTicketGeneratedAtDesc(email);
        List<TicketSummaryDto> summaries = tickets.stream()
                .map(TicketSummaryDto::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(summaries);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadTicketById(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @PathVariable Long id) {
        String email = loginSessionService.requireEmail(authorization);
        // Ids are easy to guess, so someone else's ticket gets the same answer as one that does not exist.
        Optional<TicketEntity> ticketOpt = ticketRepository.findById(id)
                .filter(ticket -> email.equalsIgnoreCase(ticket.getEmail()));
        if (ticketOpt.isEmpty() || ticketOpt.get().getPdfBlob() == null) {
            return ResponseEntity.notFound().build();
        }
        TicketEntity ticket = ticketOpt.get();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=E-Ticket_" + ticket.getPnr() + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(ticket.getPdfBlob());
    }

    private void saveTicket(TicketRequestDto request, String pnr, byte[] pdfBytes) {
        TicketEntity ticket = new TicketEntity();
        ticket.setFlightName(request.getFlightName());
        ticket.setRoute(request.getRoute());
        ticket.setPnr(pnr);
        ticket.setEmail(request.getEmail());
        ticket.setPdfBlob(pdfBytes);
        // Stored as UTC whatever the server's time zone; TicketSummaryDto adds the offset for the browser.
        ticket.setTicketGeneratedAt(LocalDateTime.now(ZoneOffset.UTC));
        ticket.setTravelDate(parseTravelDate(request.getDate()));
        ticket.setDepartureTime(request.getTime());
        ticket.setArrivalTime(request.getArrivalTime());
        ticket.setFromCity(cityName(request.getFromCity()));
        ticket.setToCity(cityName(request.getToCity()));
        ticket.setFlightLabel(request.getFlightLabel());
        ticketRepository.save(ticket);
    }

    /** Null when the date is missing or unreadable: the customer still gets the ticket, just no reminder. */
    static LocalDate parseTravelDate(String date) {
        if (date == null) return null;
        try {
            return LocalDate.parse(date.trim(), TICKET_DATE);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** "Mumbai" from "Mumbai, IN - Chatrapati Shivaji Airport (BOM)". */
    static String cityName(String airportLabel) {
        return airportLabel == null ? null : airportLabel.split(",", 2)[0].trim();
    }

    private String generatePnr() {
        return UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
