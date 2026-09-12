package com.test.coupen.ai.tool.booking;

import com.test.coupen.ai.booking.model.BookingSummary;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.tool.AiTool;
import com.test.coupen.ai.tool.ToolConversation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Steps 7 to 9 — the reviewed booking, plus the number to forward it to.
 */
@Component
public class BookingSummaryTool implements AiTool {

    private static final Logger log = LoggerFactory.getLogger(BookingSummaryTool.class);

    private final BookingSessionService bookingSessionService;
    private final TravelAgentProperties properties;

    public BookingSummaryTool(BookingSessionService bookingSessionService,
                              TravelAgentProperties properties) {
        this.bookingSessionService = bookingSessionService;
        this.properties = properties;
    }

    @Tool(name = "getBookingSummary", description = """
            Produce the final booking summary once a flight is selected and every passenger has a
            name and an email. Returns flight details, passenger list, fare, taxes, any discount,
            the grand total, and the number the customer must forward the summary to.
            Refuses with the missing step if anything is still outstanding.
            This does not book or hold anything and takes no payment.
            """)
    public BookingSummary getBookingSummary(ToolContext toolContext) {
        String conversationId = ToolConversation.conversationId(toolContext);
        log.info("TOOL getBookingSummary invoked | conversationId={}", conversationId);

        try {
            return bookingSessionService.buildSummary(conversationId);
        } catch (Exception ex) {
            log.error("getBookingSummary failed | conversationId={}", conversationId, ex);
            return new BookingSummary(BookingSummary.ERROR, properties.getFallbackMessage(),
                    null, null, null, null, null, null, null, null,
                    List.of(), "INR", null, null, null, null,
                    properties.getBooking().getForwardToNumber(), null, null);
        }
    }

    // There is deliberately no getBookingState tool.
    //
    // It existed so the model could ask where the booking stood — but the answer was already
    // loaded server-side before the turn began, and every call cost a full extra request: system
    // prompt, tool schemas and history re-sent, purely to learn something we knew. On a
    // rate-limited tier that was often the difference between answering and hitting the TPM cap.
    //
    // The state is now written into the system prompt by TravelAgentSystemPromptProvider. That is
    // cheaper and strictly more reliable, because the model cannot choose not to look.
}
