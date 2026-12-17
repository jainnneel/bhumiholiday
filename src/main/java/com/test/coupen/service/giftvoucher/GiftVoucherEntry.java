package com.test.coupen.service.giftvoucher;

/**
 * One uploaded row. {@code validationError} is set when the row cannot be queried.
 * The PIN is a credential: it exists only in memory for the life of the batch and is
 * masked in {@link #toString()} so it cannot leak through logging.
 */
public record GiftVoucherEntry(int rowNumber, String number, String pin, String validationError) {

    public static String mask(String number) {
        if (number == null || number.length() <= 4) {
            return "XXXX";
        }
        return "X".repeat(number.length() - 4) + number.substring(number.length() - 4);
    }

    public String maskedNumber() {
        return mask(number);
    }

    @Override
    public String toString() {
        return "GiftVoucherEntry[row=" + rowNumber + ", number=" + maskedNumber() + ", pin=****]";
    }
}
