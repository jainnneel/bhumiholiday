package com.test.coupen.entity;

public enum UserRole {
    TRAVELLER,
    /** A travel agent whose application was approved. Whether they may see agent prices is their status, checked on every request. */
    AGENT,
    ADMIN
}
