package com.test.coupen.service.giftvoucher;

import java.math.BigDecimal;

/** What a provider returns for one voucher. {@code balance} is non-null only for SUCCESS. */
public record BalanceLookup(ResultStatus status, BigDecimal balance, String message) {

    public static BalanceLookup success(BigDecimal balance) {
        return new BalanceLookup(ResultStatus.SUCCESS, balance, null);
    }

    public static BalanceLookup invalid(String message) {
        return new BalanceLookup(ResultStatus.INVALID_CARD, null, message);
    }

    public static BalanceLookup failed(String message) {
        return new BalanceLookup(ResultStatus.FAILED, null, message);
    }
}
