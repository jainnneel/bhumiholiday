package com.test.coupen.ai.model;

import com.test.coupen.ai.booking.model.BookingStateView;

/**
 * Everything known about a turn before the model is called.
 *
 * <p>Exists so the booking state is loaded exactly once per turn and then shared by the two
 * things that need it — the system prompt and the tool selection. Both used to be the model's
 * problem: it had to call a tool to discover the state, and it was offered every tool
 * regardless. Resolving both server-side removes a round trip and most of the tool schema from
 * the request.</p>
 *
 * @param message      the inbound customer message
 * @param bookingState authoritative booking state, never null
 */
public record AgentTurn(ChatMessage message, BookingStateView bookingState) {
}
