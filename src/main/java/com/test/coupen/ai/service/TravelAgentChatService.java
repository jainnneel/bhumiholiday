package com.test.coupen.ai.service;

import com.test.coupen.ai.booking.model.BookingStateView;
import com.test.coupen.ai.booking.service.BookingSessionService;
import com.test.coupen.ai.config.TravelAgentProperties;
import com.test.coupen.ai.model.AgentReply;
import com.test.coupen.ai.model.AgentTurn;
import com.test.coupen.ai.model.ChatMessage;
import com.test.coupen.ai.prompt.SystemPromptProvider;
import com.test.coupen.ai.tool.ToolConversation;
import com.test.coupen.ai.tool.ToolSelector;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.metadata.Usage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Drives one turn of conversation through the agent.
 *
 * <p>Knows nothing about WhatsApp and nothing about flights. Adding a hotel or booking tool
 * requires no change here — the model decides which tool to invoke, so there is deliberately
 * no keyword routing in this class.</p>
 */
@Service
public class TravelAgentChatService implements ChatService {

    private static final Logger log = LoggerFactory.getLogger(TravelAgentChatService.class);

    /** Guards against a runaway or hostile inbound payload reaching the model. */
    private static final int MAX_INBOUND_CHARS = 2000;

    private final ChatClient chatClient;
    private final ChatMemory chatMemory;
    private final SystemPromptProvider systemPromptProvider;
    private final BookingSessionService bookingSessionService;
    private final ToolSelector toolSelector;
    private final TravelAgentProperties properties;
    private final List<ConversationScopedStore> conversationScopedStores;

    public TravelAgentChatService(ChatClient travelAgentChatClient,
                                  ChatMemory travelChatMemory,
                                  SystemPromptProvider systemPromptProvider,
                                  BookingSessionService bookingSessionService,
                                  ToolSelector toolSelector,
                                  TravelAgentProperties properties,
                                  List<ConversationScopedStore> conversationScopedStores) {
        this.chatClient = travelAgentChatClient;
        this.chatMemory = travelChatMemory;
        this.systemPromptProvider = systemPromptProvider;
        this.bookingSessionService = bookingSessionService;
        this.toolSelector = toolSelector;
        this.properties = properties;
        this.conversationScopedStores = conversationScopedStores;
    }

    @Override
    public AgentReply reply(ChatMessage message) {
        Objects.requireNonNull(message, "message must not be null");
        long startedAt = System.currentTimeMillis();
        String conversationId = message.conversationId();

        if (!StringUtils.hasText(message.text())) {
            return AgentReply.degraded(
                    "I can only read text messages at the moment. Please type your travel request.",
                    elapsed(startedAt));
        }

        String userText = truncate(message.text().trim());
        log.info("Agent turn start | conversationId={} channel={} chars={}",
                conversationId, message.channel(), userText.length());
        log.debug("Inbound text | conversationId={} text='{}'", conversationId, userText);

        try {
            // Loaded once and used twice: it goes into the system prompt so the model never has
            // to spend a round trip discovering it, and it drives which tools are advertised.
            BookingStateView bookingState = bookingSessionService.currentState(conversationId);
            AgentTurn turn = new AgentTurn(message, bookingState);
            ToolCallback[] tools = toolSelector.select(bookingState);

            log.debug("Turn context | conversationId={} nextAction={} toolsOffered={}",
                    conversationId, bookingState.nextAction(), tools.length);

            ChatResponse response = chatClient.prompt()
                    .system(systemPromptProvider.render(turn))
                    .user(userText)
                    .toolCallbacks(tools)
                    // Scopes MessageChatMemoryAdvisor to this customer's history.
                    .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                    // Identity for stateful tools. Passed out-of-band rather than as a tool
                    // parameter so the model — and therefore customer text — cannot influence
                    // whose booking a tool reads or writes.
                    .toolContext(Map.of(ToolConversation.CONVERSATION_ID, conversationId))
                    .call()
                    .chatResponse();

            String text = extractText(response);
            if (!StringUtils.hasText(text)) {
                log.error("Model returned an empty completion | conversationId={}", conversationId);
                return AgentReply.degraded(properties.getFallbackMessage(), elapsed(startedAt));
            }

            AgentReply reply = buildReply(response, text, elapsed(startedAt));
            log.info("Agent turn done | conversationId={} latencyMs={} promptTokens={} "
                            + "completionTokens={} totalTokens={} replyChars={}",
                    conversationId, reply.latencyMs(), reply.promptTokens(),
                    reply.completionTokens(), reply.totalTokens(), reply.text().length());
            log.debug("Outbound text | conversationId={} text='{}'", conversationId, reply.text());
            return reply;

        } catch (Exception ex) {
            // Model outage, tool-execution blow-up, rate limit, timeout — the customer still
            // gets a coherent answer and the stack trace lands in the logs with context.
            log.error("Agent turn failed | conversationId={} channel={}",
                    conversationId, message.channel(), ex);
            return AgentReply.degraded(properties.getFallbackMessage(), elapsed(startedAt));
        }
    }

    @Override
    public void resetConversation(String conversationId) {
        if (!StringUtils.hasText(conversationId)) {
            return;
        }
        chatMemory.clear(conversationId);

        // Clearing the transcript without clearing the booking would leave a selected flight and
        // passenger list that the customer believes they discarded.
        for (ConversationScopedStore store : conversationScopedStores) {
            try {
                store.clear(conversationId);
            } catch (Exception ex) {
                log.error("Failed to clear {} | conversationId={}",
                        store.getClass().getSimpleName(), conversationId, ex);
            }
        }
        log.info("Conversation reset | conversationId={} storesCleared={}",
                conversationId, conversationScopedStores.size());
    }

    private String extractText(ChatResponse response) {
        if (response == null || response.getResult() == null
                || response.getResult().getOutput() == null) {
            return null;
        }
        return response.getResult().getOutput().getText();
    }

    private AgentReply buildReply(ChatResponse response, String text, long latencyMs) {
        int prompt = -1;
        int completion = -1;
        int total = -1;

        if (response.getMetadata() != null && response.getMetadata().getUsage() != null) {
            Usage usage = response.getMetadata().getUsage();
            prompt = usage.getPromptTokens() == null ? -1 : usage.getPromptTokens();
            completion = usage.getCompletionTokens() == null ? -1 : usage.getCompletionTokens();
            total = usage.getTotalTokens() == null ? -1 : usage.getTotalTokens();
        }
        return new AgentReply(text.trim(), false, prompt, completion, total, latencyMs);
    }

    private String truncate(String text) {
        return text.length() <= MAX_INBOUND_CHARS ? text : text.substring(0, MAX_INBOUND_CHARS);
    }

    private long elapsed(long startedAt) {
        return System.currentTimeMillis() - startedAt;
    }
}
