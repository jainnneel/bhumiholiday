package com.test.coupen.agency.model;

/** What an enquiry does with its coupon. RESERVED and USED count towards the coupon's limits. */
public enum CouponState {
    NONE,
    RESERVED,
    USED,
    RELEASED
}
