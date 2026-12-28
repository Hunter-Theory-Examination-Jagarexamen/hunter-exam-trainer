package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.ProgressOverTimeResponse;
import com.hunterexam.backend.dto.RecentExamResponse;
import com.hunterexam.backend.dto.StatisticsSummaryResponse;
import com.hunterexam.backend.dto.SubjectPerformanceResponse;
import com.hunterexam.backend.service.MockExamStatisticsService;
import com.hunterexam.backend.service.StatisticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST controller for user statistics.
 * <p>
 * Provides endpoints for retrieving the authenticated user's
 * question mastery and mock exam results.
 */
@RestController
@RequestMapping("/api/statistics")
public class StatisticsController {

    private final StatisticsService statisticsService;
    private final MockExamStatisticsService mockExamStatisticsService;

    public StatisticsController(StatisticsService statisticsService,
                                MockExamStatisticsService mockExamStatisticsService) {
        this.statisticsService = statisticsService;
        this.mockExamStatisticsService = mockExamStatisticsService;
    }

    /**
     * Returns how many scored mock exams the authenticated user has, and the
     * best one.
     *
     * @param authentication authentication information from Spring Security
     * @return the mock exam summary; all zero without exams
     */
    @GetMapping("/summary")
    public ResponseEntity<StatisticsSummaryResponse> getSummary(Authentication authentication) {
        return ResponseEntity.ok(mockExamStatisticsService.getSummary(authentication.getName()));
    }

    /**
     * Returns the authenticated user's five most recent scored mock exams.
     *
     * @param authentication authentication information from Spring Security
     * @return the exams, newest first
     */
    @GetMapping("/recent-exams")
    public ResponseEntity<List<RecentExamResponse>> getRecentExams(Authentication authentication) {
        return ResponseEntity.ok(mockExamStatisticsService.getRecentExams(authentication.getName()));
    }

    /**
     * Returns the authenticated user's question mastery for every subject in
     * the bank: mastered questions ÷ questions in the subject.
     * <p>
     * The user's email is obtained from the JWT authentication context
     * so that statistics are retrieved only for the currently logged-in user.
     *
     * @param authentication authentication information from Spring Security
     * @return question mastery per subject, ordered by subject id
     */
    @GetMapping("/subjects")
    public ResponseEntity<List<SubjectPerformanceResponse>> getSubjectPerformance(
            Authentication authentication) {

        String email = authentication.getName();

        List<SubjectPerformanceResponse> responses =
                statisticsService.getSubjectPerformance(email);

        return ResponseEntity.ok(responses);
    }

    /**
     * Returns the share of the whole question bank the user had mastered at
     * the end of each day, for the last {@code weeks} calendar weeks, the
     * current one included (default 4).
     *
     * @param authentication authentication info from Spring Security
     * @param weeks          number of weeks to show (1–12; the page offers 4,
     *                       8 and 12)
     * @return one point per day for up to 4 weeks, otherwise one per week,
     *         oldest first
     */
    @GetMapping("/progress")
    public ResponseEntity<List<ProgressOverTimeResponse>> getProgressOverTime(
            Authentication authentication,
            @RequestParam(defaultValue = "4") int weeks) {

        // Guard against invalid values
        int safeWeeks = Math.max(1, Math.min(weeks, 12));

        return ResponseEntity.ok(
                statisticsService.getProgressOverTime(
                        authentication.getName(),
                        safeWeeks
                )
        );
    }
}
