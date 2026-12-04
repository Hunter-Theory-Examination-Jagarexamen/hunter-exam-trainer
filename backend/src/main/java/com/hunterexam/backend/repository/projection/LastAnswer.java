package com.hunterexam.backend.repository.projection;

import java.time.LocalDateTime;

/**
 * When a student last gave a counted answer (see
 * {@code AttemptQuestionRepository.COUNTED_ANSWER}): one row per student,
 * from a {@code GROUP BY} query, so no entity fits.
 *
 * @param userId     the student
 * @param answeredAt their latest counted answer
 */
public record LastAnswer(Long userId, LocalDateTime answeredAt) {
}
