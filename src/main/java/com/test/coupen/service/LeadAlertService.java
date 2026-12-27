package com.test.coupen.service;

import com.test.coupen.dto.LeadView;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import static com.test.coupen.service.BackgroundMailer.oneLine;

/** Emails the team about a new lead, after it was saved. */
@Service
public class LeadAlertService {

    private final BackgroundMailer mailer;
    private final String[] recipients;
    private final String siteUrl;

    public LeadAlertService(BackgroundMailer mailer,
                            @Value("${app.leads.alert-emails:}") String recipients,
                            @Value("${app.site-url:https://www.bhumiholidays.in}") String siteUrl) {
        this.mailer = mailer;
        this.recipients = BackgroundMailer.addresses(recipients);
        this.siteUrl = siteUrl;
    }

    public void send(LeadView lead) {
        String trip = lead.to() == null ? "" : ": " + (lead.from() == null ? "" : lead.from() + " to ") + lead.to();
        mailer.send("lead " + lead.enquiryNumber(),
                new BackgroundMailer.Mail(recipients, "New lead " + lead.enquiryNumber() + trip, text(lead), null));
    }

    private String text(LeadView lead) {
        StringBuilder text = new StringBuilder();
        line(text, "Enquiry", lead.enquiryNumber());
        line(text, "Name", lead.name());
        line(text, "WhatsApp", "https://wa.me/" + lead.phone());
        line(text, "Email", lead.email());
        line(text, "From", lead.from());
        line(text, "To", lead.to());
        line(text, "Travel month", lead.travelMonth() == null ? null : DisplayText.month(lead.travelMonth()));
        line(text, "Has a quote", lead.hasQuote() == null ? null : lead.hasQuote() ? "Yes" : "No");
        line(text, "Quoted price", lead.quotedPrice() == null ? null : "Rs. " + lead.quotedPrice().toPlainString());
        line(text, "Budget", lead.budget() == null ? null : "Rs. " + lead.budget().toPlainString());
        line(text, "Travellers", lead.travellers());
        line(text, "Check trains", lead.checkTrains() ? "Yes" : null);
        line(text, "Form", lead.source().getLabel());
        line(text, "We promised to reply by", lead.replyPromised());
        line(text, "Same number as", lead.sameNumberAs());
        if (lead.details() != null) {
            text.append('\n').append(lead.details()).append('\n');
        }
        return text.append("\nAll leads: ").append(siteUrl).append("/login?next=/admin/leads\n").toString();
    }

    private static void line(StringBuilder text, String label, Object value) {
        if (value != null) {
            text.append(label).append(": ").append(oneLine(value.toString())).append('\n');
        }
    }
}
