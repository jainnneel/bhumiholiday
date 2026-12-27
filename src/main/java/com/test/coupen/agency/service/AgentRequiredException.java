package com.test.coupen.agency.service;

/** The signed-in person is not an approved agent. Answered with 403 by GlobalExceptionHandler. */
public class AgentRequiredException extends RuntimeException {

    public AgentRequiredException() {
        super("This area is for approved travel agents.");
    }
}
