package com.hunterexam.backend.dto;

import lombok.Getter;

import java.time.LocalDateTime;

/**
 * One of the user's most recent scored mock exams.
 * <p>
 * Includes the number of correct answers, total questions,
 * score, whether the exam was passed, and completion date.
 */
@Getter
public class RecentExamResponse {

    private Long id;
    private long correctAnswers;
    private long totalQuestions;
    private long score;
    private boolean passed;
    private LocalDateTime completedAt;

    public RecentExamResponse(
            Long id,
            long correctAnswers,
            long totalQuestions,
            long score,
            boolean passed,
            LocalDateTime completedAt
    ) {
        this.id = id;
        this.correctAnswers = correctAnswers;
        this.totalQuestions = totalQuestions;
        this.score = score;
        this.passed = passed;
        this.completedAt = completedAt;
    }
}
