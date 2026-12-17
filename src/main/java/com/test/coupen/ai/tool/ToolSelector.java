package com.test.coupen.ai.tool;

import com.test.coupen.ai.booking.model.BookingStateView;
import org.springframework.ai.tool.ToolCallback;

/**
 * Chooses which tools to advertise for a given turn.
 *
 * <p>Tool schemas are re-sent on every leg of every request, so an unusable tool is not free —
 * it is a recurring tax on the token budget. A customer who has not searched yet cannot possibly
 * need {@code getBookingSummary}.</p>
 */
public interface ToolSelector {

    ToolCallback[] select(BookingStateView state);
}
