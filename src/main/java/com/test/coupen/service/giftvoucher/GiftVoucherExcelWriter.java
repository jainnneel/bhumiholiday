package com.test.coupen.service.giftvoucher;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

/** Builds the downloadable sample template and the results export. Results never contain PINs. */
@Component
public class GiftVoucherExcelWriter {

    private static final DateTimeFormatter TS =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneId.systemDefault());

    public byte[] template() {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Vouchers");
            CellStyle text = wb.createCellStyle();
            text.setDataFormat(wb.createDataFormat().getFormat("@"));
            sheet.setDefaultColumnStyle(0, text);
            sheet.setDefaultColumnStyle(1, text);
            Row header = sheet.createRow(0);
            header.createCell(0).setCellValue("GV Number");
            header.createCell(1).setCellValue("GV PIN");
            Row sample = sheet.createRow(1);
            sample.createCell(0).setCellValue("0000000000000001");
            sample.createCell(1).setCellValue("000001");
            sheet.setColumnWidth(0, 28 * 256);
            sheet.setColumnWidth(1, 14 * 256);
            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Could not build template", e);
        }
    }

    public byte[] export(List<BalanceResult> results) {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Balances");
            String[] cols = {"Sr. No.", "GV Number", "Balance", "Status", "Error Message", "Checked At"};
            Row header = sheet.createRow(0);
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }
            int r = 1;
            for (BalanceResult res : results) {
                Row row = sheet.createRow(r++);
                row.createCell(0).setCellValue(res.rowNumber());
                row.createCell(1).setCellValue(res.maskedNumber());
                if (res.balance() != null) {
                    row.createCell(2).setCellValue(res.balance().doubleValue());
                }
                row.createCell(3).setCellValue(res.status().name());
                row.createCell(4).setCellValue(res.errorMessage() == null ? "" : res.errorMessage());
                row.createCell(5).setCellValue(res.checkedAt() == null ? "" : TS.format(res.checkedAt()));
            }
            for (int i = 0; i < cols.length; i++) {
                sheet.setColumnWidth(i, 22 * 256);
            }
            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Could not build export", e);
        }
    }
}
