package com.test.coupen.ai.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Arrays;
import java.util.regex.Pattern;

/**
 * States which LLM is actually wired at startup.
 *
 * <p>Provider is chosen by an environment variable, so "which model answered that customer?" is
 * otherwise unanswerable from the logs. This prints the resolved endpoint and model once, and
 * fails loudly on a missing key rather than letting every conversation die with an opaque 401.</p>
 */
@Component
public class LlmProviderStartupLogger {

    private static final Logger log = LoggerFactory.getLogger(LlmProviderStartupLogger.class);

    /** Sentinel defaults from the provider profiles — a real key never looks like this. */
    private static final String UNSET_SUFFIX = "_API_KEY_NOT_SET";

    private static final String GEMINI_OPENAI_HOST = "generativelanguage.googleapis.com";

    /** Matches {@code gemini-3-flash-preview}, {@code models/gemini-3-pro}, and the like. */
    /** Must match the fallback in {@code spring.profiles.include=llm-${LLM_PROVIDER:...}}. */
    static final String DEFAULT_PROVIDER = "hosted";

    private static final Pattern GEMINI_3 = Pattern.compile(
            "^(models/)?gemini-3\\b.*", Pattern.CASE_INSENSITIVE);

    /**
     * Whether this endpoint and model combination will reject our tool calls.
     *
     * <p>Gemini 3 requires the {@code thought_signature} it emits alongside a function call to be
     * echoed on the next request. Spring AI's {@code OpenAiApi.ChatCompletionMessage.ToolCall} has
     * no field for it, so Jackson discards it on the way in and the follow-up request is rejected
     * with {@code INVALID_ARGUMENT}. The tool loop can never complete, which means every booking
     * conversation degrades to the fallback message.</p>
     *
     * <p>Only applies to the OpenAI-compatible endpoint — a native Gemini transport that models
     * the field would not have the problem, and Groq is unaffected entirely.</p>
     */
    public static boolean rejectsToolCallsWithoutThoughtSignature(String baseUrl, String model) {
        if (!StringUtils.hasText(baseUrl) || !StringUtils.hasText(model)) {
            return false;
        }
        return baseUrl.contains(GEMINI_OPENAI_HOST) && GEMINI_3.matcher(model.trim()).matches();
    }

    private final Environment environment;
    private final TravelAgentProperties properties;

    public LlmProviderStartupLogger(Environment environment, TravelAgentProperties properties) {
        this.environment = environment;
        this.properties = properties;
    }

    @PostConstruct
    void logActiveProvider() {
        String provider = environment.getProperty("LLM_PROVIDER", DEFAULT_PROVIDER);
        String baseUrl = environment.getProperty("spring.ai.openai.base-url", "unset");
        String completionsPath = environment.getProperty(
                "spring.ai.openai.chat.completions-path", "/v1/chat/completions");
        String model = environment.getProperty("spring.ai.openai.chat.options.model", "unset");
        String apiKey = environment.getProperty("spring.ai.openai.api-key", "");

        log.info("LLM provider: {} | endpoint={}{} | model={} | temperature={} | "
                        + "lenientNumericSchema={}",
                provider, baseUrl, completionsPath, model,
                environment.getProperty("spring.ai.openai.chat.options.temperature", "default"),
                properties.getTools().isLenientNumericSchema());

        boolean activeProfileMatches = Arrays.asList(environment.getActiveProfiles())
                .contains("llm-" + provider);
        if (!activeProfileMatches) {
            log.warn("Profile 'llm-{}' is not active — provider settings may not have been "
                            + "applied. Active profiles: {}",
                    provider, Arrays.toString(environment.getActiveProfiles()));
        }

        if (rejectsToolCallsWithoutThoughtSignature(baseUrl, model)) {
            if (properties.getGemini().isRelayThoughtSignatures()) {
                log.info("Model '{}' requires thought-signature echo on tool calls — the relay "
                        + "is enabled and will carry it below the Spring AI model layer.", model);
            } else {
                log.error("""
                        Model '{}' is a Gemini 3 series model on the OpenAI-compatible endpoint, \
                        but travel.agent.gemini.relay-thought-signatures is false. Tool calling \
                        WILL fail with INVALID_ARGUMENT on the second leg of every call, and every \
                        booking conversation will degrade to the fallback message. \
                        Enable the relay, or set GEMINI_MODEL to a gemini-2.5 model.""", model);
            }
        }

        if (isApiKeyMissing(apiKey)) {
            log.error("No API key configured for LLM provider '{}'. Set the environment variable "
                            + "for this provider ({}) — every conversation will fail with 401 "
                            + "until it is set.",
                    provider, "groq".equals(provider) ? "GROQ_API_KEY" : "GEMINI_API_KEY");
        }
    }

    /**
     * A blank key, or one still holding the profile's sentinel default, means nobody supplied
     * credentials. Detected at boot because the alternative is discovering it as a 401 on a
     * live customer conversation.
     */
    public static boolean isApiKeyMissing(String apiKey) {
        return !StringUtils.hasText(apiKey) || apiKey.trim().endsWith(UNSET_SUFFIX);
    }
}
