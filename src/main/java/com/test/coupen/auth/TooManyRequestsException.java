package com.test.coupen.auth;

/** The same visitor, email or phone number asked too often. Answered with 429 by GlobalExceptionHandler. */
public class TooManyRequestsException extends RuntimeException {

    public TooManyRequestsException(String message) {
        super(message);
    }
}
