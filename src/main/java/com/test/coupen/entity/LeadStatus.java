package com.test.coupen.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum LeadStatus {
    NEW("New"),
    CONTACTED("Contacted"),
    QUOTED("Quoted"),
    BOOKED("Booked"),
    LOST("Lost");

    /** As the admin page shows it. */
    private final String label;
}
