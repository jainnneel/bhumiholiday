package com.test.coupen.ai.prompt;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.model.AgentTurn;
import com.test.coupen.ai.model.ChatMessage;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Renders {@code prompts/travel-agent-system.st}.
 *
 * <p>Keeping the prompt in a resource rather than a Java string means product and support can
 * review and change agent behaviour in a diff without reading Java.</p>
 */
@Component
public class TravelAgentSystemPromptProvider implements SystemPromptProvider {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final Resource template;
    private final TravelAgentProperties properties;
    private final ZoneId zoneId;

    public TravelAgentSystemPromptProvider(
            @Value("classpath:prompts/travel-agent-system.st") Resource template,
            TravelAgentProperties properties) {
        this.template = template;
        this.properties = properties;
        this.zoneId = ZoneId.of(properties.getTimezone());
    }

    @Override
    public String render(AgentTurn turn) {
        LocalDate today = LocalDate.now(zoneId);
        LocalTime now = LocalTime.now(zoneId);

        Map<String, Object> model = new HashMap<>();
        model.put("agency_name", properties.getAgencyName());
        model.put("customer_name", customerName(turn == null ? null : turn.message()));
        model.put("current_date", today.toString());
        model.put("current_day", today.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH));
        model.put("current_time", now.format(TIME_FORMAT));
        model.put("timezone", properties.getTimezone());
        model.put("booking_state", describe(turn == null ? null : turn.bookingState()));

        return new PromptTemplate(template).render(model);
    }

    /**
     * Renders the booking state as a handful of lines in the system prompt.
     *
     * <p>This is what replaces the {@code getBookingState} tool. The state was already loaded
     * server-side, so asking the model to fetch it cost a full extra request — prompt, tool
     * schemas and history re-sent — to learn something we knew before the turn began. Stating it
     * up front costs roughly sixty tokens and is also strictly more reliable: the model cannot
     * choose not to look.</p>
     */
    private String describe(BookingStateView state) {
        if (state == null) {
            return "stage: NEW\nnext action: SEARCH_FLIGHTS";
        }
        StringBuilder text = new StringBuilder();
        text.append("stage: ").append(state.stage() == null ? "NEW" : state.stage());
        text.append("\nnext action: ")
                .append(state.nextAction() == null ? "SEARCH_FLIGHTS" : state.nextAction());

        if (state.selectedFlightId() != null) {
            text.append("\nselected flight: ").append(state.selectedFlightId());
            if (StringUtils.hasText(state.selectedFlight())) {
                text.append(" — ").append(state.selectedFlight());
            }
        }
        if (state.passengerCount() != null) {
            text.append("\npassengers: ").append(state.passengerCount());
            if (state.passengersCollected() != null) {
                text.append(" (").append(state.passengersCollected()).append(" with details)");
            }
        }
        List<String> outstanding = state.outstandingDetails();
        if (outstanding != null && !outstanding.isEmpty()) {
            text.append("\nstill needed: ").append(String.join("; ", outstanding));
        }
        return text.toString();
    }

    /**
     * WhatsApp profile names are customer-controlled free text. Trim, bound the length and
     * strip newlines so a crafted profile name cannot inject extra instruction lines into
     * the system prompt.
     */
    private String customerName(ChatMessage message) {
        String raw = message == null ? null : message.senderName();
        if (!StringUtils.hasText(raw)) {
            return "a customer";
        }
        String sanitised = raw.replaceAll("[\\r\\n]", " ").trim();
        return sanitised.length() > 60 ? sanitised.substring(0, 60) : sanitised;
    }
}
