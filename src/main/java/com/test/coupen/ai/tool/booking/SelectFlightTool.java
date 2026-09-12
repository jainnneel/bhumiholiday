package com.test.coupen.ai.tool.booking;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.tool.AiTool;
import com.test.coupen.ai.tool.ToolConversation;
import com.test.coupen.ai.config.TravelAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

/**
 * Step 2 — records which flight the customer picked.
 */
@Component
public class SelectFlightTool implements AiTool {

    private static final Logger log = LoggerFactory.getLogger(SelectFlightTool.class);

    private final BookingSessionService bookingSessionService;
    private final TravelAgentProperties properties;

    public SelectFlightTool(BookingSessionService bookingSessionService,
                            TravelAgentProperties properties) {
        this.bookingSessionService = bookingSessionService;
        this.properties = properties;
    }

    @Tool(name = "selectFlight", description = """
            Record the flight the customer chose, using the Flight ID from the options already
            shown in this chat. Call this whenever the customer indicates a choice — a bare number
            such as "101", "the second one", "IndiGo wala", or "book 102". A bare number in a chat
            where flight options were shown is a selection, never a new search.
            Returns the updated booking state and the single next step to take.
            """)
    public BookingStateView selectFlight(
            @ToolParam(description = "The Flight ID exactly as shown to the customer, e.g. 101.")
            int flightId,
            ToolContext toolContext) {

        String conversationId = ToolConversation.conversationId(toolContext);
        log.info("TOOL selectFlight invoked | conversationId={} flightId={}", conversationId, flightId);

        try {
            return bookingSessionService.selectFlight(conversationId, flightId);
        } catch (Exception ex) {
            log.error("selectFlight failed | conversationId={} flightId={}", conversationId, flightId, ex);
            return BookingStateView.error(properties.getFallbackMessage(), null, null);
        }
    }
}
