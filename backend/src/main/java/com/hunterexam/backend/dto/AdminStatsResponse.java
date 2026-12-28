package com.hunterexam.backend.dto;

/**
 * Counts shown in the admin pages' navigation.
 *
 * @param unhandledFeedbackCount feedback items not yet marked as handled
 */
public record AdminStatsResponse(
        long unhandledFeedbackCount
) {}
