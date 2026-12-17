package com.test.coupen.service.giftvoucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Thread-safe progress holder for one upload. Holds results only — never PINs. */
public class BalanceJob {

    public enum State { RUNNING, COMPLETED, STOPPED }

    public record View(String jobId, State state, int total, int processed, int succeeded, int failed,
                       int skipped, BigDecimal totalBalance, String stopReason, List<BalanceResult> results) {
    }

    private final String jobId;
    private final int total;
    private final List<BalanceResult> results = new ArrayList<>();
    private State state = State.RUNNING;
    private String stopReason;
    private Instant finishedAt;

    BalanceJob(String jobId, int total) {
        this.jobId = jobId;
        this.total = total;
    }

    synchronized void add(BalanceResult result) {
        results.add(result);
    }

    synchronized void finish(State finalState, String reason) {
        this.state = finalState;
        this.stopReason = reason;
        this.finishedAt = Instant.now();
    }

    synchronized Instant finishedAt() {
        return finishedAt;
    }

    public synchronized View view() {
        int ok = 0;
        int bad = 0;
        int skipped = 0;
        BigDecimal sum = BigDecimal.ZERO;
        for (BalanceResult r : results) {
            switch (r.status()) {
                case SUCCESS -> {
                    ok++;
                    sum = sum.add(r.balance());
                }
                case INVALID_CARD, FAILED -> bad++;
                default -> skipped++;
            }
        }
        List<BalanceResult> sorted = new ArrayList<>(results);
        sorted.sort(Comparator.comparingInt(BalanceResult::rowNumber));
        return new View(jobId, state, total, results.size(), ok, bad, skipped, sum, stopReason, sorted);
    }
}
