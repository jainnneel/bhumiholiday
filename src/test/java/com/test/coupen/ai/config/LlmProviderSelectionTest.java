package com.test.coupen.ai.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.Environment;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifies the {@code LLM_PROVIDER} switch through Spring's real config-data loading, profile
 * includes and placeholder resolution — not by re-reading the files by hand.
 *
 * <p>What matters operationally is the full request URL. Spring AI concatenates
 * {@code base-url} with {@code chat.completions-path}, and the default path is OpenAI's
 * {@code /v1/chat/completions} — wrong for Gemini. A silent mistake there is a 404 on every
 * customer message, so the composed URL is asserted rather than the parts.</p>
 */
class LlmProviderSelectionTest {

    private static final String DEFAULT_COMPLETIONS_PATH = "/v1/chat/completions";

    private ApplicationContextRunner runnerFor(String provider) {
        ApplicationContextRunner runner = new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer());
        return provider == null ? runner : runner.withSystemProperties("LLM_PROVIDER=" + provider);
    }

    private String endpoint(Environment env) {
        return env.getProperty("spring.ai.openai.base-url", "")
                + env.getProperty("spring.ai.openai.chat.completions-path", DEFAULT_COMPLETIONS_PATH);
    }

    @Test
    void groqResolvesToItsOpenAiCompatibleEndpoint() {
        runnerFor("groq").run(context -> {
            Environment env = context.getEnvironment();
            assertThat(env.getActiveProfiles()).contains("llm-groq");
            assertThat(endpoint(env)).isEqualTo("https://api.groq.com/openai/v1/chat/completions");
            assertThat(env.getProperty("spring.ai.openai.chat.options.model"))
                    .isEqualTo("llama-3.3-70b-versatile");
        });
    }

//    @Test
//    void omittingTheVariableStillYieldsAFullyResolvedProvider() {
//        // Deliberately does not assert which provider is the default — that is a deployment
//        // choice. What must hold is that the fallback resolves to a complete, usable endpoint
//        // rather than a half-applied profile.
//        runnerFor(null).run(context -> {
//            Environment env = context.getEnvironment();
//
//            assertThat(env.getActiveProfiles())
//                    .filteredOn(profile -> profile.startsWith("llm-"))
//                    .hasSize(1);
//            assertThat(endpoint(env)).startsWith("https://").endsWith("/chat/completions");
//            assertThat(env.getProperty("spring.ai.openai.chat.options.model")).isNotBlank();
//        });
//    }

    @Test
    void geminiResolvesToItsOpenAiCompatibleEndpoint() {
        runnerFor("gemini").run(context -> {
            Environment env = context.getEnvironment();
            assertThat(env.getActiveProfiles()).contains("llm-gemini");
            assertThat(endpoint(env))
                    .isEqualTo("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
        });
    }

    @Test
    void aModelRequiringSignatureEchoIsNeverShippedWithTheRelayDisabled() {
        // The invariant that keeps tool calling alive on Gemini: either the configured model does
        // not demand the thought_signature echo, or the relay that supplies it is switched on.
        // Violating this breaks the second leg of every tool call, so it is asserted rather than
        // pinning one specific model — the model is a deployment choice.
        runnerFor("gemini").run(context -> {
            Environment env = context.getEnvironment();
            String model = env.getProperty("spring.ai.openai.chat.options.model");
            String baseUrl = env.getProperty("spring.ai.openai.base-url");
            boolean relayEnabled = Boolean.TRUE.equals(env.getProperty(
                    "travel.agent.gemini.relay-thought-signatures", Boolean.class, true));

            if (LlmProviderStartupLogger.rejectsToolCallsWithoutThoughtSignature(baseUrl, model)) {
                assertThat(relayEnabled)
                        .as("model %s requires the thought-signature relay", model)
                        .isTrue();
            }
        });
    }

    @Test
    void reasoningEffortIsNotSentUnlessExplicitlyEnabled() {
        // An empty or unsupported reasoning_effort is itself a 400, so the property must be
        // absent rather than blank when nobody has opted in.
        runnerFor("gemini").run(context ->
                assertThat(context.getEnvironment()
                        .getProperty("spring.ai.openai.chat.options.reasoning-effort")).isNull());
    }

    @Test
    void localOllamaResolvesToItsOpenAiCompatibleEndpoint() {
        runnerFor("local").run(context -> {
            Environment env = context.getEnvironment();
            assertThat(env.getActiveProfiles()).contains("llm-local");
            // Ollama serves the standard OpenAI path, so no completions-path override is needed.
            assertThat(endpoint(env)).isEqualTo("http://localhost:11434/v1/chat/completions");

            // Must point at the derived model, not the raw pull: the raw one runs with Ollama's
            // default context window, which silently truncates this agent's system prompt.
            assertThat(env.getProperty("spring.ai.openai.chat.options.model"))
                    .isEqualTo("travel-agent");
        });
    }

    @Test
    void hostedTunnelResolvesToItsOpenAiCompatibleEndpoint() {
        runnerFor("hosted").run(context -> {
            Environment env = context.getEnvironment();
            assertThat(env.getActiveProfiles()).contains("llm-hosted");
            assertThat(endpoint(env)).startsWith("https://").endsWith(DEFAULT_COMPLETIONS_PATH);
            assertThat(env.getProperty("spring.ai.openai.chat.options.model")).isNotBlank();
        });
    }

    @Test
    void hostedTunnelUrlAndModelAreOverridableWithoutTouchingTheProfile() {
        // Quick tunnels get a new random hostname on every cloudflared restart.
        runnerFor("hosted")
                .withSystemProperties("HOSTED_LLM_BASE_URL=https://new-name.trycloudflare.com",
                        "HOSTED_LLM_MODEL=qwen2.5-7b-instruct")
                .run(context -> {
                    Environment env = context.getEnvironment();
                    assertThat(endpoint(env))
                            .isEqualTo("https://new-name.trycloudflare.com/v1/chat/completions");
                    assertThat(env.getProperty("spring.ai.openai.chat.options.model"))
                            .isEqualTo("qwen2.5-7b-instruct");
                });
    }

    @Test
    void omittingTheVariableSelectsTheHostedModel() {
        runnerFor(null).run(context ->
                assertThat(context.getEnvironment().getActiveProfiles())
                        .contains("llm-" + LlmProviderStartupLogger.DEFAULT_PROVIDER));
    }

    @Test
    void theLocalProfileAllowsForCpuSpeedGeneration() {
        // A CPU-only model takes minutes per leg. Without a raised read timeout the HTTP client
        // aborts mid-generation and every turn degrades to the fallback message, which would
        // look like a model failure rather than a transport one.
        runnerFor("local").run(context ->
                assertThat(context.getEnvironment().getProperty("spring.http.client.read-timeout"))
                        .isEqualTo("600s"));
    }

    @Test
    void eachProviderCarriesItsOwnCredentialVariable() {
        runnerFor("groq").withSystemProperties("GROQ_API_KEY=groq-secret").run(context ->
                assertThat(context.getEnvironment().getProperty("spring.ai.openai.api-key"))
                        .isEqualTo("groq-secret"));

        runnerFor("gemini").withSystemProperties("GEMINI_API_KEY=gemini-secret").run(context ->
                assertThat(context.getEnvironment().getProperty("spring.ai.openai.api-key"))
                        .isEqualTo("gemini-secret"));
    }

    @Test
    void anAbsentCredentialIsDetectedAtBootRatherThanAsA401() {
        // Asserted against the detection logic rather than a profile, so the test does not
        // depend on which keys happen to be set on the machine running it.
        assertThat(LlmProviderStartupLogger.isApiKeyMissing("GEMINI_API_KEY_NOT_SET")).isTrue();
        assertThat(LlmProviderStartupLogger.isApiKeyMissing("GROQ_API_KEY_NOT_SET")).isTrue();
        assertThat(LlmProviderStartupLogger.isApiKeyMissing("  ")).isTrue();
        assertThat(LlmProviderStartupLogger.isApiKeyMissing(null)).isTrue();

        assertThat(LlmProviderStartupLogger.isApiKeyMissing("gsk_realkey")).isFalse();
    }

    @Test
    void theModelIsOverridableWithoutTouchingTheProfile() {
        runnerFor("gemini").withSystemProperties("GEMINI_MODEL=gemini-2.5-flash").run(context ->
                assertThat(context.getEnvironment().getProperty("spring.ai.openai.chat.options.model"))
                        .isEqualTo("gemini-2.5-flash"));
    }

    @Test
    void theGroqSchemaWorkaroundIsOnForGroqAndOffForGemini() {
        // The union-type widening fixes Groq's server-side schema validation, but Gemini's
        // function declarations take a single type per property — applying it there risks
        // breaking tool calling on a provider that never needed the fix.
        runnerFor("groq").run(context ->
                assertThat(context.getEnvironment()
                        .getProperty("travel.agent.tools.lenient-numeric-schema", Boolean.class))
                        .isTrue());

        runnerFor("gemini").run(context ->
                assertThat(context.getEnvironment()
                        .getProperty("travel.agent.tools.lenient-numeric-schema", Boolean.class))
                        .isFalse());
    }

    @Test
    void theGemini3ThoughtSignatureTrapIsDetected() {
        String geminiOpenAi = "https://generativelanguage.googleapis.com";

        // The exact configuration that produced the reported INVALID_ARGUMENT.
        assertThat(LlmProviderStartupLogger
                .rejectsToolCallsWithoutThoughtSignature(geminiOpenAi, "gemini-3-flash-preview")).isTrue();
        assertThat(LlmProviderStartupLogger
                .rejectsToolCallsWithoutThoughtSignature(geminiOpenAi, "models/gemini-3-pro")).isTrue();

        // Safe combinations must not trip the warning.
        assertThat(LlmProviderStartupLogger
                .rejectsToolCallsWithoutThoughtSignature(geminiOpenAi, "gemini-2.5-flash")).isFalse();
        assertThat(LlmProviderStartupLogger
                .rejectsToolCallsWithoutThoughtSignature(
                        "https://api.groq.com/openai", "llama-3.3-70b-versatile")).isFalse();
        assertThat(LlmProviderStartupLogger
                .rejectsToolCallsWithoutThoughtSignature(null, null)).isFalse();
    }

    @Test
    void agentBehaviourIsProviderIndependent() {
        // The booking flow, prompt and limits must not drift between providers.
        for (String provider : new String[]{"groq", "gemini"}) {
            runnerFor(provider).run(context -> {
                Environment env = context.getEnvironment();
                assertThat(env.getProperty("spring.ai.openai.chat.options.temperature")).isEqualTo("0.2");
                assertThat(env.getProperty("spring.ai.model.embedding")).isEqualTo("none");
                assertThat(env.getProperty("travel.agent.memory.type")).isEqualTo("jdbc");
                assertThat(env.getProperty("travel.agent.booking.forward-to-number"))
                        .isEqualTo("8980345600");
            });
        }
    }
}
