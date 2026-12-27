package com.test.coupen.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** The form a lead came from. */
@Getter
@RequiredArgsConstructor
public enum LeadSource {
    HOMEPAGE("Homepage"),
    CHECK_MY_QUOTE("Check my quote"),
    PACKAGE("Package page"),
    GROUP_BOOKING("Group booking"),
    CONTACT("Contact page"),
    FLIGHT("Flight enquiry");

    /** As the admin page shows it. */
    private final String label;

    /** The enquiry form, which always asks about a trip. The other forms ask for different things. */
    public boolean isEnquiryForm() {
        return this == HOMEPAGE || this == CHECK_MY_QUOTE || this == PACKAGE;
    }
}
