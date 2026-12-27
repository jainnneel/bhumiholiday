package com.test.coupen.dto;

import java.util.List;

/** @param page counted from 0 */
public record LeadPage(List<LeadView> leads, int page, int totalPages, long total) {
}
