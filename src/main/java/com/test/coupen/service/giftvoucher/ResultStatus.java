package com.test.coupen.service.giftvoucher;

/** Outcome of one voucher row. A failure is never reported as a zero balance. */
public enum ResultStatus {
    SUCCESS,
    /** Provider said the number/PIN pair is not valid. */
    INVALID_CARD,
    /** Enquiry could not be completed (timeout, unreadable response, row validation). */
    FAILED,
    /** Same GV number already present earlier in the batch; not queried again. */
    DUPLICATE,
    /** Batch stopped (CAPTCHA / session / provider restriction) before this row was reached. */
    NOT_PROCESSED
}
