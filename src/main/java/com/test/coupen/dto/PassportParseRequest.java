package com.test.coupen.dto;

import jakarta.validation.constraints.Size;

/**
 * OCR output submitted for parsing.
 *
 * <p>Recognition happens in the browser, so the passport image itself never reaches the server.
 * That keeps the document off the wire and out of the application logs, at the cost of making
 * this payload untrusted: it is ordinary client input and is treated as such. The check digits
 * inside the machine-readable zone are what make that acceptable — a forged or corrupted zone
 * fails the arithmetic rather than being taken at face value.</p>
 *
 * <p>Callers may send {@code rawText} alone and let the server find the zone, or send the two
 * lines directly when the client has already isolated them. Sending both is the normal case: the
 * lines give the reliable fields and the full text supplies the printed ones.</p>
 */
public record PassportParseRequest(

        /* A full-page OCR dump. Capped well above a passport page so a runaway payload is
         * rejected at the edge rather than driving regex work on megabytes of text. */
        @Size(max = 20_000, message = "must not exceed 20000 characters")
        String rawText,

        @Size(max = 100, message = "must not exceed 100 characters")
        String mrzLine1,

        @Size(max = 100, message = "must not exceed 100 characters")
        String mrzLine2) {

    /** True when the caller isolated the machine-readable zone itself. */
    public boolean hasExplicitMrz() {
        return hasText(mrzLine1) && hasText(mrzLine2);
    }

    public boolean hasRawText() {
        return hasText(rawText);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
