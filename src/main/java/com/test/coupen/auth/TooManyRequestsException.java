package com.test.coupen.auth;

/** The same visitor, email or phone number asked too often. Answered with 429 by GlobalExceptionHandler. */
public class TooManyRequestsException extends RuntimeException {

    private final int retryAfterSeconds;

    public TooManyRequestsException(String message) {
        this(message, 0);
    }

    /** @param retryAfterSeconds when asking again can help; 0 when we do not say */
    public TooManyRequestsException(String message, int retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public int getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
