package com.test.coupen.service.giftvoucher;

import java.math.BigDecimal;
import java.time.Instant;

/** One result row as shown to the user. Holds the masked number only; never the PIN. */
public record BalanceResult(int rowNumber, String maskedNumber, ResultStatus status,
                            BigDecimal balance, String errorMessage, Instant checkedAt) {
}
