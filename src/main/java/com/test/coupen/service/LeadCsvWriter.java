package com.test.coupen.service;

import com.test.coupen.dto.LeadView;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Leads as a file Excel opens correctly and safely. */
public final class LeadCsvWriter {

    private static final DateTimeFormatter INDIA_TIME =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("Asia/Kolkata"));
    private static final String HEADER = "Enquiry,Received,Status,Contacted,Name,WhatsApp,Email,From,To,Travel month,"
            + "Has a quote,Quoted price,Budget,Travellers,Check trains,Form,Package,Reply promised,Details,Notes";

    private LeadCsvWriter() {
    }

    public static String write(List<LeadView> leads) {
        // The first character tells Excel the file is UTF-8, so Hindi and Gujarati names survive.
        return Stream.concat(Stream.of(HEADER), leads.stream().map(LeadCsvWriter::row))
                .collect(Collectors.joining("\r\n", "\uFEFF", "\r\n"));
    }

    private static String row(LeadView lead) {
        return Stream.of(lead.enquiryNumber(), time(lead.createdAt()), lead.status(), time(lead.contactedAt()),
                        lead.name(), spaced(lead.phone()), lead.email(), lead.from(), lead.to(), lead.travelMonth(),
                        lead.hasQuote() == null ? null : lead.hasQuote() ? "Yes" : "No",
                        lead.quotedPrice() == null ? null : lead.quotedPrice().toPlainString(),
                        lead.budget() == null ? null : lead.budget().toPlainString(),
                        lead.travellers(), lead.checkTrains() ? "Yes" : "No", lead.source(), lead.packageSlug(),
                        lead.replyPromise(), lead.details(), lead.notes())
                .map(LeadCsvWriter::cell)
                .collect(Collectors.joining(","));
    }

    /** A cell starting with one of these runs as a formula in Excel. The apostrophe makes it plain text. */
    static String cell(Object value) {
        String text = value == null ? "" : value.toString();
        if (text.stripLeading().matches("(?s)[=+\\-@].*") || text.startsWith("\t") || text.startsWith("\r")) {
            text = "'" + text;
        }
        return '"' + text.replace("\"", "\"\"") + '"';
    }

    /**
     * "91 98765 43210". Without the spaces Excel shows 9.19877E+11. Other countries group their digits
     * differently, so those get a "+" instead, which {@link #cell} turns into text.
     */
    private static String spaced(String phone) {
        return phone.matches("91\\d{10}") ? phone.replaceFirst("91(\\d{5})", "91 $1 ") : "+" + phone;
    }

    private static String time(Instant when) {
        return when == null ? null : INDIA_TIME.format(when);
    }
}
