package com.test.coupen.entity;

/** The form a lead came from. */
public enum LeadSource {
    HOMEPAGE,
    CHECK_MY_QUOTE,
    PACKAGE,
    GROUP_BOOKING,
    CONTACT,
    FLIGHT;

    /** The enquiry form, which always asks about a trip. The other forms ask for different things. */
    public boolean isEnquiryForm() {
        return this == HOMEPAGE || this == CHECK_MY_QUOTE || this == PACKAGE;
    }
}
