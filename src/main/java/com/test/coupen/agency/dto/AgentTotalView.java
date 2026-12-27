package com.test.coupen.agency.dto;

import java.math.BigDecimal;

/**
 * @param profit        of the issued bookings with a known cost; null when there are none
 * @param withoutCost   issued bookings whose cost nobody entered, which the profit leaves out
 */
public record AgentTotalView(Long agentId, String agencyName, long issued, BigDecimal issuedDiscount,
                             BigDecimal reservedDiscount, BigDecimal profit, long withoutCost) {
}
