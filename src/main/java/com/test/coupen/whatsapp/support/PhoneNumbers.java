package com.test.coupen.whatsapp.support;

/**
 * Phone numbers are personal data. Logs are shipped to Grafana/Loki and retained, so nothing
 * here ever writes a full MSISDN.
 */
public final class PhoneNumbers {

    private PhoneNumbers() {
    }

    /** {@code 919876543210} becomes {@code ********3210}. */
    public static String mask(String phone) {
        if (phone == null || phone.isBlank()) {
            return "unknown";
        }
        String trimmed = phone.trim();
        if (trimmed.length() <= 4) {
            return "*".repeat(trimmed.length());
        }
        return "*".repeat(trimmed.length() - 4) + trimmed.substring(trimmed.length() - 4);
    }
}
