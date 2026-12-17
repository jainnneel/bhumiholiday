package com.test.coupen.service.giftvoucher;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class WoohooSeleniumBalanceProviderTest {

    @Test
    void parseBalance_rupeeText_returnsAmount() {
        assertEquals(new BigDecimal("0.00"), WoohooSeleniumBalanceProvider.parseBalance("Available Balance: \u20B90.00\nExpiry Date: 2027/10/29"));
        assertEquals(new BigDecimal("1250.50"), WoohooSeleniumBalanceProvider.parseBalance("Available Balance: Rs. 1,250.50"));
    }

    @Test
    void parseBalance_noBalanceText_returnsNullNeverZero() {
        assertNull(WoohooSeleniumBalanceProvider.parseBalance("Check your card balance"));
        assertNull(WoohooSeleniumBalanceProvider.parseBalance(null));
    }
}
