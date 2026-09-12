package com.test.coupen.ai.tool.booking;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.model.PassengerDetail;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.AiTool;
import com.test.coupen.ai.tool.ToolConversation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Steps 4 and 6 — passenger head count, then the per-passenger name and email.
 *
 * <p>Parsing the many shapes a customer might type ("Neel Jain, neel@gmail.com" on one line, or a
 * "Passenger 1" block, or a correction to just one field) is left to the model, which is good at
 * it. This tool receives the already-structured result and owns validation and merge semantics,
 * which the model is not reliable at.</p>
 */
@Component
public class PassengerDetailsTool implements AiTool {

    private static final Logger log = LoggerFactory.getLogger(PassengerDetailsTool.class);

    private final BookingSessionService bookingSessionService;
    private final TravelAgentProperties properties;

    public PassengerDetailsTool(BookingSessionService bookingSessionService,
                                TravelAgentProperties properties) {
        this.bookingSessionService = bookingSessionService;
        this.properties = properties;
    }

    @Tool(name = "setPassengerCount", description = """
            Record how many people are travelling. Call this only when the booking state says the
            passenger count is still unknown and the customer has just stated it.
            If the count was already captured during the flight search, do not call this and do not
            ask the customer again.
            """)
    public BookingStateView setPassengerCount(
            @ToolParam(description = "Total number of travellers, including children and infants.")
            int passengerCount,
            ToolContext toolContext) {

        String conversationId = ToolConversation.conversationId(toolContext);
        log.info("TOOL setPassengerCount invoked | conversationId={} count={}",
                conversationId, passengerCount);

        try {
            return bookingSessionService.setPassengerCount(conversationId, passengerCount);
        } catch (Exception ex) {
            log.error("setPassengerCount failed | conversationId={}", conversationId, ex);
            return BookingStateView.error(properties.getFallbackMessage(), null, null);
        }
    }

    @Tool(name = "savePassengerDetails", description = """
            Save passenger names, and the one contact email for the booking.
            Send a flat list of passengers. Include only what the customer just provided, and send
            a single entry when they are correcting one passenger.
            Positions are 1-based and must match the order the passengers were asked for.
            The booking has a single contact email shared by everyone travelling — put it on any
            one entry and it applies to the whole booking.
            Do not invent, transliterate or complete a name or an email the customer did not give;
            leave the field out instead.
            Returns which passengers are still outstanding.
            """)
    public BookingStateView savePassengerDetails(
            @ToolParam(description = "The passenger records supplied in this message.")
            List<PassengerInput> passengers,
            ToolContext toolContext) {

        String conversationId = ToolConversation.conversationId(toolContext);
        // Count only — names and email addresses are customer PII and must not reach the logs.
        log.info("TOOL savePassengerDetails invoked | conversationId={} records={}",
                conversationId, passengers == null ? 0 : passengers.size());

        try {
            List<PassengerDetail> details = passengers == null ? List.of() : passengers.stream()
                    .filter(java.util.Objects::nonNull)
                    .map(p -> new PassengerDetail(p.position(), p.fullName(), p.email()))
                    .toList();

            return bookingSessionService.savePassengerDetails(conversationId, details);
        } catch (Exception ex) {
            log.error("savePassengerDetails failed | conversationId={}", conversationId, ex);
            return BookingStateView.error(properties.getFallbackMessage(), null, null);
        }
    }

    /**
     * One passenger as extracted by the model.
     *
     * <p>Deliberately a flat record inside a plain list. Wrapping the list in an outer object is
     * rejected by Groq at the schema-validation stage, because Llama emits
     * {@code {"passengers": [{"position": 1, "fullName": "..."}]}} — the obvious shape for a tool
     * with this name — and the provider fails the request before it reaches us. The schema has to
     * match what the model actually produces.</p>
     *
     * <p>The booking's single shared email is enforced in
     * {@code DefaultBookingSessionService#savePassengerDetails} rather than in the schema: it is a
     * business rule, and expressing it by restructuring the tool arguments is what caused the
     * mismatch.</p>
     *
     * @param position 1-based passenger number
     * @param fullName full name, omit if not supplied
     * @param email    contact email; one per booking, applied to every passenger
     */
    public record PassengerInput(
            @ToolParam(description = "1-based passenger number, e.g. 1 for Passenger 1.")
            int position,
            @ToolParam(required = false, description = "Full name exactly as the customer wrote it.")
            String fullName,
            @ToolParam(required = false, description = "Contact email exactly as the customer wrote "
                    + "it. One email covers the whole booking.")
            String email) {
    }
}
