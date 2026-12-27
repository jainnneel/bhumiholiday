package com.test.coupen.auth;

/** The signed-in person is not an admin. Answered with 403 by GlobalExceptionHandler. */
public class AdminRequiredException extends RuntimeException {

    public AdminRequiredException() {
        super("You do not have access to this.");
    }
}
