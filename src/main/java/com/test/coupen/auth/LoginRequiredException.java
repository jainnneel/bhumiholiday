package com.test.coupen.auth;

/** The request needs a signed-in customer and has none. Answered with 401 by GlobalExceptionHandler. */
public class LoginRequiredException extends RuntimeException {

    public LoginRequiredException() {
        super("Please sign in again.");
    }
}
