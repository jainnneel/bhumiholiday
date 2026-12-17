package com.test.coupen.ai.llm.gemini;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.config.TravelAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.web.client.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Installs the Gemini thought-signature relay onto the {@code RestClient.Builder} that Spring AI's
 * OpenAI transport is built from.
 *
 * <p>A {@link RestClientCustomizer} reaches every builder obtained from the Spring bean, which is
 * how the OpenAI auto-configuration constructs its client. The interceptor itself is scoped to the
 * Gemini host, so Groq — and the WhatsApp sender, which builds its client standalone — are
 * unaffected either way.</p>
 */
@Configuration
public class GeminiCompatibilityConfig {

    private static final Logger log = LoggerFactory.getLogger(GeminiCompatibilityConfig.class);

    @Bean
    @ConditionalOnProperty(name = "travel.agent.gemini.relay-thought-signatures",
            havingValue = "true", matchIfMissing = true)
    public RestClientCustomizer geminiThoughtSignatureCustomizer(ObjectMapper objectMapper,
                                                                 TravelAgentProperties properties) {
        String host = properties.getGemini().getOpenAiCompatibleHost();
        ThoughtSignatureRelay relay = new ThoughtSignatureRelay(objectMapper);

        log.info("Gemini thought-signature relay enabled for host '{}' — tool calling on "
                + "gemini-3 models requires it.", host);

        return builder -> builder.requestInterceptor(
                new GeminiThoughtSignatureInterceptor(relay, host));
    }
}
