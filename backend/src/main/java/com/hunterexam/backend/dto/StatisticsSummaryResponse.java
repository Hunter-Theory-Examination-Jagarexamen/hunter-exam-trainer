package com.hunterexam.backend.dto;

import lombok.Getter;

/**
 * The mock exam numbers in the summary on the user's Statistics page.
 * <p>
 * Includes the number of mock exams and the best one's correct answers
 * out of its questions and whether it was passed (0 of 0, not passed,
 * without exams).
 */
@Getter
public class StatisticsSummaryResponse {

    private long mockExams;
    private long bestCorrectAnswers;
    private long bestTotalQuestions;
    private boolean bestPassed;

    public StatisticsSummaryResponse(
            long mockExams,
            long bestCorrectAnswers,
            long bestTotalQuestions,
            boolean bestPassed
    ) {
        this.mockExams = mockExams;
        this.bestCorrectAnswers = bestCorrectAnswers;
        this.bestTotalQuestions = bestTotalQuestions;
        this.bestPassed = bestPassed;
    }
}
