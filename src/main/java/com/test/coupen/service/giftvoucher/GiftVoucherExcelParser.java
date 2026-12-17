package com.test.coupen.service.giftvoucher;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;

/**
 * Reads column A (GV number) and column B (PIN) of the first sheet as text. Bad rows are kept
 * with a {@code validationError} rather than rejecting the whole file.
 */
@Component
@RequiredArgsConstructor
public class GiftVoucherExcelParser {

    private static final String NUMBER_PATTERN = "[A-Za-z0-9]{8,32}";
    private static final String PIN_PATTERN = "[A-Za-z0-9]{3,12}";

    private final WoohooConfiguration config;

    public List<GiftVoucherEntry> parse(InputStream in) {
        List<GiftVoucherEntry> entries = new ArrayList<>();
        DataFormatter formatter = new DataFormatter();
        try (Workbook workbook = WorkbookFactory.create(in)) {
            Sheet sheet = workbook.getSheetAt(0);
            for (int i = 0; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                String number = text(row, 0, formatter);
                String pin = text(row, 1, formatter);
                if (number.isEmpty() && pin.isEmpty()) {
                    continue;
                }
                if (i == 0 && number.toLowerCase().matches(".*(gv|number|card).*") && !number.matches(".*\\d{6,}.*")) {
                    continue; // header row
                }
                if (entries.size() >= config.getMaxVouchersPerBatch()) {
                    throw new IllegalArgumentException(
                            "Too many vouchers: maximum is " + config.getMaxVouchersPerBatch() + " per upload");
                }
                entries.add(new GiftVoucherEntry(i + 1, number, pin, validate(number, pin)));
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof IllegalArgumentException iae && iae.getMessage() != null
                    && iae.getMessage().startsWith("Too many")) {
                throw iae;
            }
            throw new IllegalArgumentException("Could not read the file. Upload a valid .xlsx file");
        }
        if (entries.isEmpty()) {
            throw new IllegalArgumentException("The file has no voucher rows");
        }
        return entries;
    }

    private String text(Row row, int col, DataFormatter formatter) {
        if (row == null) {
            return "";
        }
        Cell cell = row.getCell(col);
        return cell == null ? "" : formatter.formatCellValue(cell).trim();
    }

    private String validate(String number, String pin) {
        if (number.isEmpty()) {
            return "GV number is missing";
        }
        if (number.matches(".*[Ee][+-]?\\d+$") && number.contains(".")) {
            return "GV number looks like scientific notation; format the column as Text";
        }
        if (!number.matches(NUMBER_PATTERN)) {
            return "GV number must be 8-32 letters/digits";
        }
        if (pin.isEmpty()) {
            return "GV PIN is missing";
        }
        if (!pin.matches(PIN_PATTERN)) {
            return "GV PIN must be 3-12 letters/digits";
        }
        return null;
    }
}
