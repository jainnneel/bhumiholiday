package com.test.coupen.service.giftvoucher;

/**
 * Source of balances. The browser implementation can be replaced by an official Woohoo REST
 * client without touching {@link GiftVoucherBalanceService}.
 */
public interface GiftVoucherBalanceProvider {

    /**
     * @throws ProviderBlockedException when the provider refuses further enquiries
     *         (session missing, CAPTCHA, rate limit); the caller stops the batch.
     */
    BalanceLookup checkBalance(String number, String pin);
}
