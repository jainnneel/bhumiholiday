package com.test.coupen.service.giftvoucher;

import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Runs uploads as background jobs so the UI can poll progress. One job runs at a time to stay
 * within conservative provider pacing. Vouchers (including PINs) live only in the running task;
 * the job keeps masked results, and finished jobs are evicted after a retention period.
 */
@Slf4j
@Service
public class GiftVoucherBalanceService {

    private final GiftVoucherBalanceProvider provider;
    private final WoohooConfiguration config;
    private final Map<String, BalanceJob> jobs = new ConcurrentHashMap<>();
    private final ExecutorService jobRunner = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "gv-balance-job");
        t.setDaemon(true);
        return t;
    });

    public GiftVoucherBalanceService(GiftVoucherBalanceProvider provider, WoohooConfiguration config) {
        this.provider = provider;
        this.config = config;
    }

    public String submit(List<GiftVoucherEntry> entries) {
        evictExpired();
        BalanceJob job = new BalanceJob(UUID.randomUUID().toString(), entries.size());
        jobs.put(job.view().jobId(), job);
        jobRunner.submit(() -> run(job, entries));
        return job.view().jobId();
    }

    public Optional<BalanceJob.View> find(String jobId) {
        return Optional.ofNullable(jobs.get(jobId)).map(BalanceJob::view);
    }

    void run(BalanceJob job, List<GiftVoucherEntry> entries) {
        List<GiftVoucherEntry> work = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (GiftVoucherEntry e : entries) {
            if (e.validationError() != null) {
                job.add(result(e, ResultStatus.FAILED, null, e.validationError()));
            } else if (!seen.add(e.number())) {
                job.add(result(e, ResultStatus.DUPLICATE, null, "Duplicate GV number in this upload"));
            } else {
                work.add(e);
            }
        }

        AtomicInteger next = new AtomicInteger();
        Set<Integer> done = ConcurrentHashMap.newKeySet();
        String[] stopReason = new String[1];
        int workers = Math.max(1, Math.min(config.getBrowser().getMaxConcurrentRequests(), work.size()));
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        try {
            List<Callable<Void>> tasks = new ArrayList<>();
            for (int w = 0; w < workers; w++) {
                tasks.add(() -> {
                    int i;
                    while (stopReason[0] == null && (i = next.getAndIncrement()) < work.size()) {
                        GiftVoucherEntry e = work.get(i);
                        try {
                            BalanceLookup l = provider.checkBalance(e.number(), e.pin());
                            job.add(result(e, l.status(), l.balance(), l.message()));
                            done.add(e.rowNumber());
                        } catch (ProviderBlockedException b) {
                            stopReason[0] = b.getMessage();
                        } catch (RuntimeException ex) {
                            log.warn("Balance enquiry failed for {}", e.maskedNumber(), ex);
                            job.add(result(e, ResultStatus.FAILED, null, "Balance enquiry failed"));
                            done.add(e.rowNumber());
                        }
                    }
                    return null;
                });
            }
            pool.invokeAll(tasks);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            stopReason[0] = "Interrupted";
        } finally {
            pool.shutdownNow();
        }

        for (GiftVoucherEntry e : work) {
            if (!done.contains(e.rowNumber())) {
                job.add(result(e, ResultStatus.NOT_PROCESSED, null,
                        stopReason[0] == null ? "Not processed" : "Batch stopped: " + stopReason[0]));
            }
        }
        job.finish(stopReason[0] == null ? BalanceJob.State.COMPLETED : BalanceJob.State.STOPPED, stopReason[0]);
        log.info("Gift voucher job finished: {}", job.view().state());
    }

    private BalanceResult result(GiftVoucherEntry e, ResultStatus status, java.math.BigDecimal balance, String msg) {
        return new BalanceResult(e.rowNumber(), e.maskedNumber(), status, balance, msg, Instant.now());
    }

    private void evictExpired() {
        Instant cutoff = Instant.now().minus(Duration.ofMinutes(config.getJobRetentionMinutes()));
        jobs.values().removeIf(j -> j.finishedAt() != null && j.finishedAt().isBefore(cutoff));
    }

    @PreDestroy
    void shutdown() {
        jobRunner.shutdownNow();
    }
}
