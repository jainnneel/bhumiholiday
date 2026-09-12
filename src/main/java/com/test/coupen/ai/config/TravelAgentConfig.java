package com.test.coupen.ai.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.memory.InMemoryChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Assembles the travel agent: model + system behaviour + memory + tools.
 *
 * <p>Tools are injected as {@code List<AiTool>}, so a new capability is a new
 * {@code @Component} and nothing here or in the chat service changes.</p>
 */
@Configuration
@EnableConfigurationProperties(TravelAgentProperties.class)
public class TravelAgentConfig {

    private static final Logger log = LoggerFactory.getLogger(TravelAgentConfig.class);

    /**
     * Sliding-window memory keyed by conversation id.
     *
     * <p>Defaults to the JDBC repository so conversations survive restarts and are shared
     * across instances behind a load balancer — with in-memory storage a customer's context
     * silently changes depending on which pod handled the message. In-memory remains
     * available for local development via {@code travel.agent.memory.type=in-memory}.</p>
     */
    @Bean
    public ChatMemory travelChatMemory(ObjectProvider<ChatMemoryRepository> repositoryProvider,
                                       TravelAgentProperties properties) {
        boolean inMemoryRequested = "in-memory".equalsIgnoreCase(properties.getMemory().getType());
        ChatMemoryRepository repository = inMemoryRequested
                ? new InMemoryChatMemoryRepository()
                : repositoryProvider.getIfAvailable(() -> {
                    log.warn("No ChatMemoryRepository bean found — falling back to in-memory chat "
                            + "memory. Conversation context will NOT survive restarts and will not "
                            + "be shared across instances.");
                    return new InMemoryChatMemoryRepository();
                });

        log.info("Travel agent chat memory: repository={}, maxMessages={}",
                repository.getClass().getSimpleName(), properties.getMemory().getMaxMessages());

        return MessageWindowChatMemory.builder()
                .chatMemoryRepository(repository)
                .maxMessages(properties.getMemory().getMaxMessages())
                .build();
    }

    /**
     * The agent itself.
     *
     * <p>The system message is supplied per request (it carries the current date), so it is
     * intentionally not set as a default here. Model id, temperature and max tokens come from
     * {@code spring.ai.openai.chat.options.*}.</p>
     */
    /**
     * The agent itself — deliberately built with <strong>no</strong> default tools.
     *
     * <p>Tool schemas are re-sent on every leg of every request. Registering them as defaults
     * meant a customer who had not searched yet still paid for {@code getBookingSummary}'s
     * schema, twice per turn. They are now resolved per turn by {@code StageAwareToolSelector}
     * and attached by {@code TravelAgentChatService}.</p>
     */
    @Bean
    public ChatClient travelAgentChatClient(ChatClient.Builder builder,
                                            ChatMemory travelChatMemory) {
        return builder
                .defaultAdvisors(
                        MessageChatMemoryAdvisor.builder(travelChatMemory).build(),
                        new SimpleLoggerAdvisor())
                .build();
    }
}
