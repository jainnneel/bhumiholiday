package com.test.coupen.whatsapp.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * WhatsApp Cloud API settings.
 *
 * <p>{@code accessToken} and {@code appSecret} are credentials — supply them through
 * environment variables or the platform secret store, never in a committed properties file.</p>
 */
@ConfigurationProperties(prefix = "whatsapp")
public class WhatsAppProperties {

    /** Graph API host. */
    private String apiBaseUrl = "https://graph.facebook.com";

    /** Graph API version, e.g. {@code v21.0}. */
    private String apiVersion = "v21.0";

    /** Cloud API phone number id that sends the replies. */
    private String phoneNumberId;

    /** Permanent system-user access token. */
    private String accessToken;

    /** Token echoed back during Meta's webhook subscription handshake. */
    private String verifyToken;

    /**
     * Meta app secret used to validate the {@code X-Hub-Signature-256} header. When blank,
     * signature verification is skipped and a warning is logged at startup — acceptable for
     * local development only. Leaving it blank in production means anyone who learns the
     * webhook URL can drive the agent and burn LLM spend.
     */
    private String appSecret;

    /** Reject webhook bodies larger than this, in bytes. */
    private int maxPayloadBytes = 512 * 1024;

    /** Read/connect timeout for outbound send calls, in milliseconds. */
    private int requestTimeoutMs = 10_000;

    /** WhatsApp's own text-body limit is 4096 characters; stay safely below it. */
    private int maxOutboundChars = 3800;

    /** Number of recent inbound message ids retained for duplicate suppression. */
    private int dedupeCacheSize = 5_000;

    public String getApiBaseUrl() {
        return apiBaseUrl;
    }

    public void setApiBaseUrl(String apiBaseUrl) {
        this.apiBaseUrl = apiBaseUrl;
    }

    public String getApiVersion() {
        return apiVersion;
    }

    public void setApiVersion(String apiVersion) {
        this.apiVersion = apiVersion;
    }

    public String getPhoneNumberId() {
        return phoneNumberId;
    }

    public void setPhoneNumberId(String phoneNumberId) {
        this.phoneNumberId = phoneNumberId;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getVerifyToken() {
        return verifyToken;
    }

    public void setVerifyToken(String verifyToken) {
        this.verifyToken = verifyToken;
    }

    public String getAppSecret() {
        return appSecret;
    }

    public void setAppSecret(String appSecret) {
        this.appSecret = appSecret;
    }

    public int getMaxPayloadBytes() {
        return maxPayloadBytes;
    }

    public void setMaxPayloadBytes(int maxPayloadBytes) {
        this.maxPayloadBytes = maxPayloadBytes;
    }

    public int getRequestTimeoutMs() {
        return requestTimeoutMs;
    }

    public void setRequestTimeoutMs(int requestTimeoutMs) {
        this.requestTimeoutMs = requestTimeoutMs;
    }

    public int getMaxOutboundChars() {
        return maxOutboundChars;
    }

    public void setMaxOutboundChars(int maxOutboundChars) {
        this.maxOutboundChars = maxOutboundChars;
    }

    public int getDedupeCacheSize() {
        return dedupeCacheSize;
    }

    public void setDedupeCacheSize(int dedupeCacheSize) {
        this.dedupeCacheSize = dedupeCacheSize;
    }
}
