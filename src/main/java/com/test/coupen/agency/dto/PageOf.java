package com.test.coupen.agency.dto;

import java.util.List;

/** @param page counted from 0 */
public record PageOf<T>(List<T> items, int page, int totalPages, long total) {
}
