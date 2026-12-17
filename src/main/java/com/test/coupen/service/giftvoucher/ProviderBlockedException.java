package com.test.coupen.service.giftvoucher;

/**
 * The provider refused to continue: no signed-in session, a CAPTCHA challenge, or a rate
 * limit. The batch stops; we never retry around it.
 */
public class ProviderBlockedException extends RuntimeException {
    public ProviderBlockedException(String message) {
        super(message);
    }
}
