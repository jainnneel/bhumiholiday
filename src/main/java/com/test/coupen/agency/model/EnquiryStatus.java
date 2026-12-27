package com.test.coupen.agency.model;

public enum EnquiryStatus {
    /** Saved, and waiting for our team. The only status that runs out by itself. */
    SENT,
    /** Our team confirmed the fare. */
    CONFIRMED,
    ISSUED,
    CANCELLED,
    EXPIRED;

    /** Our team can still confirm, change, issue or cancel it. */
    public boolean isOpen() {
        return this == SENT || this == CONFIRMED || this == EXPIRED;
    }
}
