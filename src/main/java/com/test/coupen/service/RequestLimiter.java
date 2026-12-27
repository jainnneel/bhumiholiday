package com.test.coupen.service;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down a visitor who sends the same kind of request again and again.
 *
 * <p>Counts live in memory: addresses are personal data and need not be stored for this. The
 * limits therefore apply per running copy of the app and start again after a restart. The
 * limits that matter for security (codes per email, leads per phone) are counted in the
 * database instead.</p>
 */
@Component
public class RequestLimiter {

    private static final int MAX_VISITORS = 10_000;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    /**
     * True when this visitor may go on, false when they reached {@code max} requests in the period.
     * Many phones on one mobile network share an address, so keep {@code max} generous.
     */
    public boolean allow(String action, HttpServletRequest request, int max, Duration period) {
        String visitor = visitorAddress(request);
        if (visitor == null) {
            return true;
        }
        long now = System.nanoTime();
        if (windows.size() >= MAX_VISITORS) {
            windows.values().removeIf(window -> window.endsAt - now <= 0);
        }
        Window window = windows.compute(action + '|' + visitor, (key, current) ->
                current == null || current.endsAt - now <= 0
                        ? new Window(now + period.toNanos(), 1)
                        : new Window(current.endsAt, current.count + 1));
        return window.count <= max;
    }

    /**
     * The visitor's own address. nginx runs in front of the app and appends the address it saw
     * to X-Forwarded-For, so only the last entry can be trusted: a visitor can send the others.
     * Null when nginx did not pass it on; counting nginx itself would block everyone together.
     */
    static String visitorAddress(HttpServletRequest request) {
        String direct = request.getRemoteAddr();
        if (!isInternal(direct)) {
            return direct;
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded == null || forwarded.isBlank()) {
            return null;
        }
        String last = forwarded.substring(forwarded.lastIndexOf(',') + 1).trim();
        return last.isEmpty() || last.length() > 45 ? null : last;
    }

    private static boolean isInternal(String address) {
        try {
            InetAddress ip = InetAddress.getByName(address);
            return ip.isLoopbackAddress() || ip.isSiteLocalAddress();
        } catch (UnknownHostException e) {
            return false;
        }
    }

    private record Window(long endsAt, int count) {
    }
}
