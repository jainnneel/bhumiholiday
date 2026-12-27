package com.test.coupen.service;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import com.test.coupen.TicketRequestDto;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PdfGeneratorServiceTest {

    @Test
    void generatedAtLabel_utcInstant_isPrintedInIndianTime() {
        assertEquals("19 Dec 2026, 23:54 IST", PdfGeneratorService.generatedAtLabel(Instant.parse("2026-12-19T18:24:00Z")));
    }

    private static TicketRequestDto ticket(int passengers) {
        TicketRequestDto ticket = new TicketRequestDto();
        ticket.setFlightName("Air India");
        ticket.setFlightLabel("Air India (AI-2494)");
        ticket.setRoute("AMD \u2192 BOM");
        ticket.setFromCity("Ahmedabad, IN - Sardar Vallabh Bhai Patel (AMD)");
        ticket.setFromIata("AMD");
        ticket.setToCity("Mumbai, IN - Chatrapati Shivaji Airport (BOM)");
        ticket.setToIata("BOM");
        ticket.setDate("28/12/2026");
        ticket.setTime("23:10");
        ticket.setArrivalTime("00:50");
        ticket.setDuration("01:40 hrs (Non stop)");
        ticket.setPricePerPerson(5944.0);
        ticket.setAdults(passengers);
        ticket.setTotalPassengers(passengers);
        ticket.setPassengerNames(IntStream.range(0, passengers).mapToObj(i -> "Passenger Number " + i).toList());
        ticket.setShowPricingInformation(true);
        return ticket;
    }

    /** The text of each page. Without the logo, which comes from the internet. */
    private static List<String> pages(TicketRequestDto ticket) throws Exception {
        ClassLoaderTemplateResolver templates = new ClassLoaderTemplateResolver();
        templates.setPrefix("templates/");
        templates.setSuffix(".html");
        SpringTemplateEngine engine = new SpringTemplateEngine();
        engine.setTemplateResolver(templates);
        PdfGeneratorService service = new PdfGeneratorService();
        ReflectionTestUtils.setField(service, "templateEngine", engine);
        String html = service.ticketHtml(ticket, "ABC123").replaceFirst("src=\"https[^\"]*\"", "src=\"\"");
        PdfReader pdf = new PdfReader(PdfGeneratorService.toPdf(html));
        List<String> pages = new ArrayList<>();
        for (int page = 1; page <= pdf.getNumberOfPages(); page++) {
            pages.add(new PdfTextExtractor(pdf).getTextFromPage(page));
        }
        return pages;
    }

    @Test
    @DisplayName("a ticket is one page, with our own contact details and correct places, dates and amounts")
    void ticket_isOneCorrectPage() throws Exception {
        List<String> pages = pages(ticket(1));

        assertEquals(1, pages.size());
        String text = pages.get(0).replaceAll("[\\s\\u00a0]+", " ");
        for (String expected : List.of("info@bhumiholidays.in", "+91 89803 45600", "Ahmedabad 380009", "Ahmedabad (AMD)",
                "Mumbai (BOM)", "28 Dec 2026", "29 Dec 2026", "1 hr 40 min, non-stop", "Rs. 5,944.00", "15 kg / 7 kg", "Aadhaar")) {
            assertTrue(text.contains(expected), expected + " is missing in: " + text);
        }
        for (String wrong : List.of("GMAIL", "Ahmadabad", "Aadhar ", "Vallabh Bhai", "Chatrapati", "28/12/2026")) {
            assertFalse(text.contains(wrong), wrong);
        }
    }

    @Test
    void ticket_forManyPassengers_hasNoEmptyPage() throws Exception {
        for (int passengers : new int[]{4, 9, 12, 18}) {
            for (String page : pages(ticket(passengers))) {
                assertTrue(page.trim().length() > 80, passengers + " passengers: " + page);
            }
        }
    }

    @Test
    void generatedAtLabel_lateUtcEvening_rollsOverToNextIndianDay() {
        assertEquals("20 Dec 2026, 00:30 IST", PdfGeneratorService.generatedAtLabel(Instant.parse("2026-12-19T19:00:00Z")));
    }
}
