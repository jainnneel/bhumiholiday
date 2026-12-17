package com.test.coupen.resources;

import com.test.coupen.service.giftvoucher.BalanceJob;
import com.test.coupen.service.giftvoucher.GiftVoucherBalanceService;
import com.test.coupen.service.giftvoucher.GiftVoucherEntry;
import com.test.coupen.service.giftvoucher.GiftVoucherExcelParser;
import com.test.coupen.service.giftvoucher.GiftVoucherExcelWriter;
import com.test.coupen.service.giftvoucher.WoohooConfiguration;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Upload an .xlsx of GV number/PIN, poll the job, export results. PINs are never returned. */
@RestController
@RequestMapping("/api/gift-vouchers/balance")
@RequiredArgsConstructor
public class GiftVoucherBalanceController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final GiftVoucherBalanceService service;
    private final GiftVoucherExcelParser parser;
    private final GiftVoucherExcelWriter writer;
    private final WoohooConfiguration config;

    @PostMapping("/jobs")
    public ResponseEntity<Map<String, String>> start(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("The file is empty");
        }
        String name = file.getOriginalFilename();
        if (name == null || !name.toLowerCase().endsWith(".xlsx")) {
            throw new IllegalArgumentException("Only .xlsx files are supported");
        }
        if (file.getSize() > config.getMaxFileBytes()) {
            throw new IllegalArgumentException("File is too large");
        }
        List<GiftVoucherEntry> entries = parser.parse(file.getInputStream());
        return ResponseEntity.accepted().body(Map.of("jobId", service.submit(entries)));
    }

    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<BalanceJob.View> status(@PathVariable String jobId) {
        return service.find(jobId).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/jobs/{jobId}/export")
    public ResponseEntity<byte[]> export(@PathVariable String jobId) {
        return service.find(jobId)
                .map(v -> attachment("gift-voucher-balances.xlsx", writer.export(v.results())))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() {
        return attachment("gift-voucher-template.xlsx", writer.template());
    }

    private ResponseEntity<byte[]> attachment(String filename, byte[] body) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .contentType(XLSX)
                .body(body);
    }
}
