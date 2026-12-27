package com.test.coupen.agency.service;

import com.test.coupen.agency.model.AgentEntity;
import com.test.coupen.service.BackgroundMailer;
import com.test.coupen.service.BackgroundMailer.Mail;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import static com.test.coupen.service.BackgroundMailer.oneLine;

/** Emails about agent applications: to the owner when one arrives, to the applicant when it is decided. */
@Service
public class AgentMailService {

    private final BackgroundMailer mailer;
    private final String[] approvers;
    private final String siteUrl;

    public AgentMailService(BackgroundMailer mailer,
                            @Value("${app.agents.approval-emails:}") String approvers,
                            @Value("${app.site-url:https://www.bhumiholidays.in}") String siteUrl) {
        this.mailer = mailer;
        this.approvers = BackgroundMailer.addresses(approvers);
        this.siteUrl = siteUrl;
    }

    /**
     * Three buttons that only open the application in the admin area. Mail scanners open links by
     * themselves, so nothing is decided before the admin signs in and confirms there.
     */
    public void newApplication(AgentEntity agent) {
        String[][] details = {
                {"Agency", agent.getAgencyName()}, {"Contact person", agent.getContactPerson()},
                {"Email", agent.getEmail()}, {"Mobile", "+" + agent.getMobile()}, {"City", agent.getCity()},
                {"GST number", agent.getGst()}, {"PAN", agent.getMaskedPan()}};
        StringBuilder text = new StringBuilder("A travel agent asked for agent prices.\n\n");
        StringBuilder rows = new StringBuilder();
        for (String[] detail : details) {
            if (detail[1] != null) {
                text.append(detail[0]).append(": ").append(oneLine(detail[1])).append('\n');
                rows.append("<tr><td style='padding:4px 16px 4px 0;color:#475569'>").append(detail[0])
                        .append("</td><td style='padding:4px 0'><strong>").append(HtmlUtils.htmlEscape(detail[1]))
                        .append("</strong></td></tr>");
            }
        }
        String note = "We checked only that the GST number and PAN look right, not that they are real.";
        text.append('\n').append(note).append("\n\nOpen the application: ").append(link(agent, null)).append('\n');
        String html = "<html><body style='font-family:Arial,sans-serif;color:#0f172a'>"
                + "<h2>A travel agent asked for agent prices</h2><table>" + rows + "</table>"
                + "<p style='color:#475569'>" + note + "</p><p>"
                + button("Approve", "#0f7a41", link(agent, "approve"))
                + button("Reject", "#b45309", link(agent, "reject"))
                + button("Block", "#b91c1c", link(agent, "block"))
                + "</p><p style='color:#475569'>You sign in and confirm on the next page. Nothing changes before that.</p>"
                + "</body></html>";
        mailer.send("agent application " + agent.getId(),
                new Mail(approvers, "New agent application: " + agent.getAgencyName(), text.toString(), html));
    }

    public void decided(AgentEntity agent, boolean approved) {
        String text = "Hello " + oneLine(agent.getContactPerson()) + ",\n\n" + (approved
                ? "Your agent account for " + oneLine(agent.getAgencyName()) + " is approved.\nSign in with this email to see agent prices: "
                    + siteUrl + "/login?next=/agent\n"
                : "Thank you for applying. We cannot open an agent account for " + oneLine(agent.getAgencyName())
                    + " at the moment.\nIf you think this is a mistake, please contact us: " + siteUrl + "/contact\n")
                + "\nBhumi Holidays\n";
        mailer.send("agent decision " + agent.getId(), new Mail(new String[]{agent.getEmail()},
                approved ? "Your Bhumi Holidays agent account is approved" : "Your Bhumi Holidays agent application", text, null));
    }

    private String link(AgentEntity agent, String action) {
        String page = "/admin/agents/" + agent.getId() + (action == null ? "" : "?action=" + action);
        return siteUrl + "/login?next=" + URLEncoder.encode(page, StandardCharsets.UTF_8);
    }

    private static String button(String label, String colour, String link) {
        return "<a href='" + HtmlUtils.htmlEscape(link) + "' style='display:inline-block;margin:4px 10px 4px 0;padding:12px 24px;"
                + "border-radius:8px;color:#ffffff;text-decoration:none;font-weight:bold;background:" + colour + "'>" + label + "</a>";
    }
}
