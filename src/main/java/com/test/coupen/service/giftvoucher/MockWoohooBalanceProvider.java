package com.test.coupen.service.giftvoucher;

import java.math.BigDecimal;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Deterministic stand-in for tests and UI demos ({@code woohoo.mock.enabled=true}).
 * Number ending 0 → invalid card; ending 9 → failure; ending 7 → provider blocked; otherwise
 * the balance is the last three digits.
 */
@Component
@ConditionalOnProperty(prefix = "woohoo.mock", name = "enabled", havingValue = "true")
public class MockWoohooBalanceProvider implements GiftVoucherBalanceProvider {

    @Override
    public BalanceLookup checkBalance(String number, String pin) {
        char last = number.charAt(number.length() - 1);
        if (last == '0') {
            return BalanceLookup.invalid("Invalid card number or PIN");
        }
        if (last == '9') {
            return BalanceLookup.failed("Mock provider error");
        }
        if (last == '7') {
            throw new ProviderBlockedException("Mock provider blocked further enquiries");
        }
        String tail = number.substring(Math.max(0, number.length() - 3));
        return BalanceLookup.success(new BigDecimal(tail).setScale(2));
    }
}
