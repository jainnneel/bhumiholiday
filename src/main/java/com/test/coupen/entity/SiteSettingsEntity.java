package com.test.coupen.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** What the admin can change on the website without a deploy. One row, with id 1. */
@Entity
@Table(name = "site_settings")
@Getter
@Setter
@NoArgsConstructor
public class SiteSettingsEntity {

    public static final long ONLY_ID = 1L;

    @Id
    private Long id = ONLY_ID;

    @Column(nullable = false)
    private int replyMinutes;

    /** Days the office is closed, as "2027-01-14,2027-01-26". */
    @Column(columnDefinition = "TEXT")
    private String holidays;

    @Column(nullable = false)
    private boolean trainsEnabled;
}
