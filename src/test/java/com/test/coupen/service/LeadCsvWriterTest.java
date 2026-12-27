package com.test.coupen.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LeadCsvWriterTest {

    @Test
    void write_usesIndiaTimeAndAReadablePhoneNumber() {
        String[] lines = LeadCsvWriter.write(List.of(LeadAlertServiceTest.lead("Asha \"Ash\" Patel", "919876543210", "two\nlines")))
                .split("\r\n");

        assertTrue(lines[0].startsWith("\uFEFFEnquiry,Received"));
        assertEquals(21, lines[0].split(",").length);
        assertTrue(lines[1].startsWith("\"ENQ-10234\",\"26 Dec 2026 15:30\",\"New\",\"\",\"Asha \"\"Ash\"\" Patel\",\"+91 98765 43210\""), lines[1]);
        assertTrue(lines[1].contains("\"March 2027\",\"Yes\",\"185000\""), lines[1]);
        assertTrue(lines[1].contains("\"Homepage\",\"\",\"26 Dec 2026, 4:00 pm\""), lines[1]);
        assertTrue(lines[1].endsWith("\"ENQ-10003\""), lines[1]);
        assertTrue(lines[1].contains("\"two\nlines\""));
    }

    @Test
    void write_foreignNumber_staysInOnePiece() {
        assertTrue(LeadCsvWriter.write(List.of(LeadAlertServiceTest.lead("Asha", "971501234567", null))).contains("\"'+971501234567\""));
    }

    @ParameterizedTest
    @DisplayName("text a visitor typed never runs as a formula")
    @ValueSource(strings = {"=HYPERLINK(\"http://evil\")", "+1", "-1+2", "@SUM(A1)", "  =1", "\t=1", "+91 98765 43210+1", "+919876543210"})
    void cell_formula_becomesText(String typed) {
        assertTrue(LeadCsvWriter.cell(typed).startsWith("\"'"), LeadCsvWriter.cell(typed));
    }

    @Test
    void cell_ordinaryTextIsUnchanged() {
        assertEquals("\"\"", LeadCsvWriter.cell(null));
        assertEquals("\"Goa, India\"", LeadCsvWriter.cell("Goa, India"));
    }
}
