package com.test.coupen.agency.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;

/**
 * @param cost            what we pay the supplier, if known
 * @param acceptLowProfit go ahead although the booking earns less than the minimum
 */
public record IssueRequest(@DecimalMin("0") @DecimalMax("99999999") BigDecimal cost, boolean acceptLowProfit) {
}
