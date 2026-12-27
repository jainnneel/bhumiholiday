package com.test.coupen.service;

import com.test.coupen.dto.LeadView;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Leads as a file Excel opens correctly and safely. */
public final class LeadCsvWriter {

    private static final DateTimeFormatter INDIA_TIME =
            DateTimeFormatter.ofPattern("d MMM yyyy HH:mm", Locale.ENGLISH).withZone(ZoneId.of("Asia/Kolkata"));
    private static final String INDIAN_PHONE = "\\+91 \\d{5} \\d{5}";
    private static final String HEADER = "Enquiry,Received,Status,Contacted,Name,WhatsApp,Email,From,To,Travel month,"
            + "Has a quote,Quoted price,Budget,Travellers,Check trains,Form,Package,Reply promised,Details,Notes,Same number as";

    private LeadCsvWriter() {
    }

    public static String write(List<LeadView> leads) {
        // The first character tells Excel the file is UTF-8, so Hindi and Gujarati names survive.
        return Stream.concat(Stream.of(HEADER), leads.stream().map(LeadCsvWriter::row))
                .collect(Collectors.joining("\r\n", "\uFEFF", "\r\n"));
    }

    private static String row(LeadView lead) {
        return Stream.of(lead.enquiryNumber(), time(lead.createdAt()), lead.status().getLabel(), time(lead.contactedAt()),
                        lead.name(), phone(lead.phone()), lead.email(), lead.from(), lead.to(),
                        lead.travelMonth() == null ? null : DisplayText.month(lead.travelMonth()),
                        lead.hasQuote() == null ? null : lead.hasQuote() ? "Yes" : "No",
                        rupees(lead.quotedPrice()), rupees(lead.budget()), lead.travellers(), lead.checkTrains() ? "Yes" : "No",
                        lead.source().getLabel(), lead.packageSlug(),
                        lead.replyPromised(), lead.details(), lead.notes(), lead.sameNumberAs())
                .map(LeadCsvWriter::cell)
                .collect(Collectors.joining(","));
    }

    /**
     * A cell starting with one of these runs as a formula in Excel. The apostrophe makes it plain text.
     * An Indian phone number as {@link #phone} writes it cannot be a formula and stays readable.
     */
    static String cell(Object value) {
        String text = value == null ? "" : value.toString();
        boolean formula = text.stripLeading().matches("(?s)[=+\\-@].*") || text.startsWith("\t") || text.startsWith("\r");
        if (formula && !text.matches(INDIAN_PHONE)) {
            text = "'" + text;
        }
        return '"' + text.replace("\"", "\"\"") + '"';
    }

    /**
     * "+91 98765 43210". Without the spaces Excel shows 9.19877E+11. Other countries group their digits
     * differently, so those stay together, and {@link #cell} turns them into text.
     */
    private static String phone(String digits) {
        return "+" + digits.replaceFirst("^91(\\d{5})(\\d{5})$", "91 $1 $2");
    }

    /** "185000" or "185000.5" */
    private static String rupees(BigDecimal amount) {
        return amount == null ? null : amount.stripTrailingZeros().toPlainString();
    }

    private static String time(Instant when) {
        return when == null ? null : INDIA_TIME.format(when);
    }
}
