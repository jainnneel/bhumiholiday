package com.test.coupen.service.giftvoucher;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.List;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

class GiftVoucherBalanceServiceTest {

    private final WoohooConfiguration config = new WoohooConfiguration();
    private final GiftVoucherBalanceService service =
            new GiftVoucherBalanceService(new MockWoohooBalanceProvider(), config);

    private BalanceJob.View runJob(List<GiftVoucherEntry> entries) {
        BalanceJob job = new BalanceJob("t", entries.size());
        service.run(job, entries);
        return job.view();
    }

    private GiftVoucherEntry e(int row, String number) {
        return new GiftVoucherEntry(row, number, "123456", null);
    }

    @Test
    void run_mixedBatch_failuresDoNotAbortAndAreNeverZero() {
        BalanceJob.View v = runJob(List.of(
                e(2, "1000000000000123"), e(3, "1000000000000450"), e(4, "1000000000000009"),
                e(5, "1000000000000123")));

        assertEquals(BalanceJob.State.COMPLETED, v.state());
        assertEquals(1, v.succeeded());
        assertEquals(2, v.failed());
        assertEquals(1, v.skipped());
        assertEquals(new BigDecimal("123.00"), v.totalBalance());
        v.results().stream().filter(r -> r.status() != ResultStatus.SUCCESS)
                .forEach(r -> assertNull(r.balance()));
    }

    @Test
    void run_providerBlocked_stopsAndMarksRemainingNotProcessed() {
        BalanceJob.View v = runJob(List.of(e(2, "1000000000000111"), e(3, "1000000000000007"),
                e(4, "1000000000000222")));

        assertEquals(BalanceJob.State.STOPPED, v.state());
        assertEquals(1, v.succeeded());
        assertEquals(2, v.skipped());
        assertTrue(v.results().stream().anyMatch(r -> r.status() == ResultStatus.NOT_PROCESSED));
    }

    @Test
    void run_invalidRow_reportedWithoutCallingProvider() {
        BalanceJob.View v = runJob(List.of(new GiftVoucherEntry(2, "abc", "1", "GV number must be 8-32 letters/digits")));
        assertEquals(1, v.failed());
    }

    @Test
    void results_neverExposeFullNumberOrPin() {
        BalanceJob.View v = runJob(List.of(e(2, "1000000000000123")));
        assertEquals("XXXXXXXXXXXX0123", v.results().get(0).maskedNumber());
        assertTrue(new GiftVoucherEntry(2, "1000000000000123", "654321", null).toString().contains("pin=****"));
    }

    @Test
    void parse_keepsLeadingZerosSkipsHeaderAndFlagsBadRows() throws Exception {
        byte[] file;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet s = wb.createSheet();
            Row h = s.createRow(0);
            h.createCell(0).setCellValue("GV Number");
            h.createCell(1).setCellValue("GV PIN");
            Row r1 = s.createRow(1);
            r1.createCell(0).setCellValue("0012345678901234");
            r1.createCell(1).setCellValue("001234");
            Row r2 = s.createRow(2);
            r2.createCell(0).setCellValue("0012345678901235");
            wb.write(out);
            file = out.toByteArray();
        }
        List<GiftVoucherEntry> entries = new GiftVoucherExcelParser(config).parse(new ByteArrayInputStream(file));

        assertEquals(2, entries.size());
        assertEquals("0012345678901234", entries.get(0).number());
        assertEquals("001234", entries.get(0).pin());
        assertEquals(2, entries.get(0).rowNumber());
        assertNull(entries.get(0).validationError());
        assertEquals("GV PIN is missing", entries.get(1).validationError());
    }
}
