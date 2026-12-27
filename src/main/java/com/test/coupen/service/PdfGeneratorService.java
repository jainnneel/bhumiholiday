package com.test.coupen.service;

import com.test.coupen.TicketRequestDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import org.xhtmlrenderer.pdf.ITextRenderer;

import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class PdfGeneratorService {

    // The server runs on UTC; the ticket's booking time is printed in Indian time.
    private static final DateTimeFormatter GENERATED_AT_FORMAT =
            DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm 'IST'", Locale.ENGLISH).withZone(ZoneId.of("Asia/Kolkata"));

    @Autowired
    private TemplateEngine templateEngine;

    public byte[] generateTicketPdf(TicketRequestDto request, String pnr) throws Exception {
        return toPdf(ticketHtml(request, pnr));
    }

    String ticketHtml(TicketRequestDto request, String pnr) {
        Context context = new Context();
        request.setLogoUrl("https://res.cloudinary.com/dp4qgdivh/image/upload/v1777735815/logo_zurpen.png");
        context.setVariable("ticket", request);
        context.setVariable("pnr", pnr);
        context.setVariable("generatedAt", generatedAtLabel(Instant.now()));
        context.setVariable("from", place(request.getFromCity(), request.getFromIata()));
        context.setVariable("to", place(request.getToCity(), request.getToIata()));
        context.setVariable("duration", DisplayText.flightTime(request.getDuration()));
        LocalDate travelDate = DisplayText.ticketDate(request.getDate());
        context.setVariable("departureDate", travelDate == null ? request.getDate() : DisplayText.day(travelDate));
        context.setVariable("arrivalDate", travelDate == null ? request.getDate()
                : DisplayText.day(DisplayText.arrivalDate(travelDate, request.getTime(), request.getArrivalTime())));

        // Build per-passenger rows with type label (A/C/I)
        List<String> names = request.getPassengerNames();
        int adultCount  = request.getAdults();
        int childCount  = request.getChildren();
        int pax = request.getTotalPassengers() > 0 ? request.getTotalPassengers() : 1;
        List<String> passengerRows = new ArrayList<>();
        for (int i = 0; i < pax; i++) {
            String name = (names != null && i < names.size() && names.get(i) != null && !names.get(i).isBlank())
                    ? names.get(i) : "Passenger " + (i + 1);
            String type = i < adultCount ? "A" : i < adultCount + childCount ? "C" : "I";
            passengerRows.add(name + " (" + type + ")");
        }
        context.setVariable("passengerRows", passengerRows);

        // Calculate Total Price
        double price = request.getPricePerPerson() != null ? request.getPricePerPerson() : 0.0;
        double discount = request.getDiscountAmount() != null ? request.getDiscountAmount() : 0.0;
        double totalPrice = (price - discount) * pax;
        context.setVariable("totalPrice", totalPrice);
        context.setVariable("pricePP", price - discount);

        return templateEngine.process("ticket-template", context);
    }

    static byte[] toPdf(String html) throws Exception {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        ITextRenderer renderer = new ITextRenderer();
        renderer.setDocumentFromString(html);
        renderer.layout();
        renderer.createPDF(outputStream);

        return outputStream.toByteArray();
    }

    /** "Mumbai (BOM)" */
    private static String place(String airportLabel, String code) {
        String city = DisplayText.city(airportLabel);
        if (city == null || city.isEmpty()) {
            return code;
        }
        return code == null || code.isBlank() ? city : city + " (" + code + ")";
    }

    /** The booking time printed on the ticket, e.g. "19 Dec 2026, 23:54 IST". */
    static String generatedAtLabel(Instant at) {
        return GENERATED_AT_FORMAT.format(at);
    }
}
