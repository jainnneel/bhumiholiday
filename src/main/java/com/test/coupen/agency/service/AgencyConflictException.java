package com.test.coupen.agency.service;

/** The request was fine, but the situation changed or needs a decision. Answered with 409. */
public class AgencyConflictException extends RuntimeException {

    public enum Code {
        /** The remembered fare is too old, or its discount is gone. Search again. */
        SEARCH_AGAIN,
        /** The coupon was released when the request expired, and others used it up since. Send it again with dropCoupon. */
        COUPON_GONE,
        /** The booking would earn less than the minimum profit. Send it again with acceptLowProfit. */
        LOW_PROFIT,
        /** The step does not fit the current status. */
        NOT_ALLOWED
    }

    private final Code code;

    public AgencyConflictException(Code code, String message) {
        super(message);
        this.code = code;
    }

    public Code getCode() {
        return code;
    }
}
