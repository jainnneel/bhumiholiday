package com.test.coupen.ai.tool;

/**
 * Marker for any Spring bean that exposes one or more {@code @Tool} annotated methods
 * to the travel agent.
 *
 * <p>This is the single extension point of the agent. Adding a hotel, bus, train,
 * booking, cancellation, weather or tour-package capability means:</p>
 *
 * <ol>
 *   <li>create a {@code @Component} implementing this interface,</li>
 *   <li>annotate its entry method(s) with {@code @Tool},</li>
 * </ol>
 *
 * <p>…and nothing else. {@code TravelAgentConfig} injects every {@code AiTool} bean and
 * registers it with the {@code ChatClient}; the chat service and the webhook stay
 * untouched (Open/Closed).</p>
 */
public interface AiTool {
}
