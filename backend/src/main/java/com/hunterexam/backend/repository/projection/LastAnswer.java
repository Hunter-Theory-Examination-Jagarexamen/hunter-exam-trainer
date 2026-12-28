package com.hunterexam.backend.repository.projection;

import java.time.LocalDateTime;

/**
 * When a user last gave a counted answer (see
 * {@code AttemptQuestionRepository.COUNTED_ANSWER}): one row per user,
 * from a {@code GROUP BY} query, so no entity fits.
 *
 * @param userId     the user's id
 * @param answeredAt their latest counted answer
 */
public record LastAnswer(Long userId, LocalDateTime answeredAt) {
}
