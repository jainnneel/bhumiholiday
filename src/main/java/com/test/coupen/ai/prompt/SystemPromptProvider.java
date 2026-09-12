package com.test.coupen.ai.prompt;

import com.test.coupen.ai.model.AgentTurn;

/**
 * Supplies the system instruction for a turn.
 *
 * <p>Rendered per request rather than baked into the {@code ChatClient} at startup for two
 * reasons: it carries the current date, without which the model cannot resolve
 * "kal"/"tomorrow"; and it carries the booking state, which the model would otherwise have to
 * spend a whole tool round trip discovering.</p>
 */
public interface SystemPromptProvider {

    String render(AgentTurn turn);
}
