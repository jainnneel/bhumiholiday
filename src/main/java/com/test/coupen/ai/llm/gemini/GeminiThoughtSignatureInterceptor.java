package com.test.coupen.ai.llm.gemini;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRequest;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.http.client.support.HttpRequestWrapper;
import org.springframework.util.StreamUtils;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;

/**
 * Applies {@link ThoughtSignatureRelay} to traffic bound for Gemini's OpenAI-compatible endpoint.
 *
 * <p>Sits below Spring AI entirely: it reads the response body after buffering it, hands it to
 * the relay, and rewrites outgoing request bodies on the way past. Spring AI's model layer, the
 * tool callbacks, chat memory and the booking flow are all unaware this happens.</p>
 *
 * <p>Scoped by host so it cannot perturb Groq or any other RestClient in the application. When
 * the request body grows, the buffered {@code Content-Length} is corrected on a wrapper rather
 * than the original request, whose headers are already committed at this point.</p>
 *
 * <p><strong>Non-streaming only.</strong> The agent uses {@code ChatClient#call}; a streaming
 * response would arrive as SSE chunks that this does not attempt to reassemble. If streaming is
 * ever introduced for Gemini, this needs revisiting.</p>
 */
public class GeminiThoughtSignatureInterceptor implements ClientHttpRequestInterceptor {

    private static final Logger log = LoggerFactory.getLogger(GeminiThoughtSignatureInterceptor.class);

    private final ThoughtSignatureRelay relay;
    private final String targetHost;

    public GeminiThoughtSignatureInterceptor(ThoughtSignatureRelay relay, String targetHost) {
        this.relay = relay;
        this.targetHost = targetHost;
    }

    @Override
    public ClientHttpResponse intercept(HttpRequest request, byte[] body,
                                        ClientHttpRequestExecution execution) throws IOException {
        if (!appliesTo(request.getURI())) {
            return execution.execute(request, body);
        }

        byte[] outgoing = relay.apply(body);
        ClientHttpResponse response = outgoing == body
                ? execution.execute(request, body)
                : execution.execute(withContentLength(request, outgoing.length), outgoing);

        return bufferAndCapture(response);
    }

    private boolean appliesTo(URI uri) {
        return uri != null && uri.getHost() != null && uri.getHost().contains(targetHost);
    }

    /**
     * Rewriting the body changes its length, and the original request's {@code Content-Length}
     * was set from the pre-rewrite bytes. Sending the stale value truncates the payload, so the
     * corrected header is supplied on a wrapper.
     */
    private HttpRequest withContentLength(HttpRequest original, int length) {
        HttpHeaders headers = new HttpHeaders();
        headers.putAll(original.getHeaders());
        headers.setContentLength(length);

        return new HttpRequestWrapper(original) {
            @Override
            public HttpHeaders getHeaders() {
                return headers;
            }
        };
    }

    /**
     * The body can only be consumed once, so it is read into memory and served back from there.
     * Chat completions for this agent are a few kilobytes; buffering them is not a concern.
     */
    private ClientHttpResponse bufferAndCapture(ClientHttpResponse response) throws IOException {
        byte[] payload;
        try (InputStream in = response.getBody()) {
            payload = StreamUtils.copyToByteArray(in);
        } catch (IOException ex) {
            log.debug("Could not buffer response body for signature capture", ex);
            return response;
        }

        if (response.getStatusCode().is2xxSuccessful()) {
            relay.capture(payload);
        }
        return new BufferedResponse(response, payload);
    }

    /** Serves an already-read body so Spring AI can deserialise it normally. */
    private record BufferedResponse(ClientHttpResponse delegate, byte[] payload)
            implements ClientHttpResponse {

        @Override
        public HttpStatusCode getStatusCode() throws IOException {
            return delegate.getStatusCode();
        }

        @Override
        public String getStatusText() throws IOException {
            return delegate.getStatusText();
        }

        @Override
        public void close() {
            delegate.close();
        }

        @Override
        public InputStream getBody() {
            return new ByteArrayInputStream(payload);
        }

        @Override
        public HttpHeaders getHeaders() {
            return delegate.getHeaders();
        }
    }
}
