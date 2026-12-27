package com.test.coupen.agency.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * @param pnr             booking code of the airline or hotel; needed for flights. Null: leave it as it is
 * @param cost            what we pay the supplier, if known
 * @param acceptLowProfit go ahead although the booking earns less than the minimum
 */
public record IssueRequest(@Size(max = 120, message = "must be 120 letters or fewer") String pnr, @DecimalMin("0") @DecimalMax("99999999") BigDecimal cost, boolean acceptLowProfit) {
}
