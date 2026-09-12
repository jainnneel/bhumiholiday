package com.test.coupen.whatsapp.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;
import java.util.concurrent.ThreadPoolExecutor;

/**
 * Dedicated pool for WhatsApp conversation turns.
 *
 * <p>Meta expects a 2xx within seconds and retries otherwise, while an LLM turn with a tool
 * round-trip routinely takes 5–20 seconds. The webhook therefore acknowledges immediately and
 * the turn runs here. An isolated pool means a slow model cannot starve the Tomcat threads
 * serving the booking site.</p>
 */
@Configuration
@EnableAsync
@EnableConfigurationProperties(WhatsAppProperties.class)
public class WhatsAppAsyncConfig {

    public static final String EXECUTOR = "whatsAppExecutor";

    private static final Logger log = LoggerFactory.getLogger(WhatsAppAsyncConfig.class);

    @Bean(name = EXECUTOR)
    public Executor whatsAppExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(16);
        executor.setQueueCapacity(200);
        executor.setKeepAliveSeconds(60);
        executor.setThreadNamePrefix("wa-agent-");
        // Bounded queue + CallerRuns: under a burst the webhook thread absorbs the work and
        // Meta's own retry backpressure kicks in, rather than the queue growing without limit.
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        executor.initialize();

        log.info("WhatsApp agent executor initialised | core=4 max=16 queue=200");
        return executor;
    }
}
