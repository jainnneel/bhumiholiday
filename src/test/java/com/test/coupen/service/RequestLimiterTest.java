package com.test.coupen.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RequestLimiterTest {

    private static final Duration HOUR = Duration.ofHours(1);

    private final RequestLimiter limiter = new RequestLimiter();

    private static MockHttpServletRequest from(String address, String forwarded) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(address);
        if (forwarded != null) request.addHeader("X-Forwarded-For", forwarded);
        return request;
    }

    @Test
    void stopsAtTheLimit_perVisitorAndPerAction() {
        MockHttpServletRequest visitor = from("127.0.0.1", "49.36.1.1");
        assertTrue(limiter.allow("lead", visitor, 2, HOUR));
        assertTrue(limiter.allow("lead", visitor, 2, HOUR));
        assertFalse(limiter.allow("lead", visitor, 2, HOUR));

        assertTrue(limiter.allow("lead", from("127.0.0.1", "49.36.1.2"), 2, HOUR));
        assertTrue(limiter.allow("send-otp", visitor, 2, HOUR));
    }

    @Test
    void startsAgainAfterThePeriod() throws InterruptedException {
        MockHttpServletRequest visitor = from("127.0.0.1", "49.36.1.1");
        assertTrue(limiter.allow("lead", visitor, 1, Duration.ofMillis(20)));
        assertFalse(limiter.allow("lead", visitor, 1, Duration.ofMillis(20)));
        Thread.sleep(40);
        assertTrue(limiter.allow("lead", visitor, 1, Duration.ofMillis(20)));
    }

    @Test
    @DisplayName("a visitor cannot get a fresh limit by sending a made-up address")
    void onlyTheAddressAddedByNginxCounts() {
        assertEquals("49.36.1.1", RequestLimiter.visitorAddress(from("127.0.0.1", "1.2.3.4, 49.36.1.1")));
        assertEquals("8.8.8.8", RequestLimiter.visitorAddress(from("8.8.8.8", "1.2.3.4")));
    }

    @Test
    @DisplayName("when nginx does not pass the address on, nobody is blocked for everyone else")
    void unknownVisitor_isAllowed() {
        assertNull(RequestLimiter.visitorAddress(from("127.0.0.1", null)));
        for (int i = 0; i < 5; i++) assertTrue(limiter.allow("lead", from("127.0.0.1", null), 1, HOUR));
    }
}
