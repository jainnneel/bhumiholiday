package com.test.coupen.ai.model;

/**
 * The agent's answer for one inbound message.
 *
 * @param text       final, customer-ready text produced by the LLM
 * @param degraded   true when {@link #text} is the static fallback because the model or a
 *                   downstream tool failed. Lets the channel layer decide whether to alert,
 *                   and keeps failures visible in metrics instead of silently looking normal.
 * @param promptTokens     prompt tokens billed, -1 when unknown
 * @param completionTokens completion tokens billed, -1 when unknown
 * @param totalTokens      total tokens billed, -1 when unknown
 * @param latencyMs        wall-clock time spent inside the agent
 */
public record AgentReply(
        String text,
        boolean degraded,
        int promptTokens,
        int completionTokens,
        int totalTokens,
        long latencyMs
) {

    public static AgentReply degraded(String text, long latencyMs) {
        return new AgentReply(text, true, -1, -1, -1, latencyMs);
    }
}
