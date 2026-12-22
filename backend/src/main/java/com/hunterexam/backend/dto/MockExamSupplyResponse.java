package com.hunterexam.backend.dto;

/**
 * Whether there are enough questions for a mock exam, so the admin can be
 * warned when there are not. An exam can't start while {@code available} is
 * lower than {@code required}.
 *
 * @param available questions a mock exam can pick from now
 * @param required  questions a mock exam has
 */
public record MockExamSupplyResponse(int available, int required) {
}
