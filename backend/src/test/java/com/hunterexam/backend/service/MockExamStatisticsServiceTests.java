package com.hunterexam.backend.service;

import com.hunterexam.backend.domain.ExamRules;
import com.hunterexam.backend.dto.RecentExamResponse;
import com.hunterexam.backend.dto.StatisticsSummaryResponse;
import com.hunterexam.backend.entity.User;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.AttemptQuestionRepository;
import com.hunterexam.backend.repository.UserRepository;
import com.hunterexam.backend.repository.projection.MockExamScore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.LongStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link MockExamStatisticsService}. The repositories are Mockito
 * mocks; the queries themselves are tested in the repository tests.
 */
@ExtendWith(MockitoExtension.class)
class MockExamStatisticsServiceTests {

    private static final String EMAIL = "user@example.test";

    @Mock UserRepository userRepository;
    @Mock AttemptQuestionRepository attemptQuestionRepository;

    private MockExamStatisticsService mockExamStatisticsService;
    private User user;
    private final LocalDateTime now = LocalDateTime.now();

    @BeforeEach
    void setUp() {
        mockExamStatisticsService = new MockExamStatisticsService(userRepository, attemptQuestionRepository,
                new ExamRules(70, 60, 60));
        user = new User();
        user.setId(1L);
        user.setEmail(EMAIL);
    }

    /** A scored 70-question mock exam, {@code daysAgo} days old. */
    private MockExamScore exam(long attemptId, long correct, int daysAgo) {
        return new MockExamScore(attemptId, user.getId(), now.minusDays(daysAgo), null, 70L, correct);
    }

    @Test
    void summaryCountsScoredExams() {
        // Arrange: two scored exams (63/70 = 90 %, 49/70 = 70 %)
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(attemptQuestionRepository.findScoredMockExams(List.of(user)))
                .thenReturn(List.of(exam(2, 63, 1), exam(1, 49, 3)));

        // Act
        StatisticsSummaryResponse summary = mockExamStatisticsService.getSummary(EMAIL);

        // Assert
        assertEquals(2, summary.getMockExams());
        assertEquals(63, summary.getBestCorrectAnswers());
        assertEquals(70, summary.getBestTotalQuestions());
        assertTrue(summary.isBestPassed());   // 63 of 70 is above the pass mark
    }

    @Test
    void newUserSeesZeroEverywhere() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));

        StatisticsSummaryResponse summary = mockExamStatisticsService.getSummary(EMAIL);

        assertEquals(0, summary.getMockExams());
        assertEquals(0, summary.getBestCorrectAnswers());
        assertEquals(0, summary.getBestTotalQuestions());
        assertFalse(summary.isBestPassed());
    }

    @Test
    void recentExamsShowTheFiveNewestExamsWithTheirScores() {
        // Arrange: 7 scored exams, newest first (attempt ids 7..1), as the query returns them
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        List<MockExamScore> exams = LongStream.rangeClosed(1, 7)
                .map(n -> 8 - n)
                .mapToObj(id -> exam(id, 60, (int) (8 - id)))
                .toList();
        when(attemptQuestionRepository.findScoredMockExams(List.of(user))).thenReturn(exams);

        // Act
        List<RecentExamResponse> recent = mockExamStatisticsService.getRecentExams(EMAIL);

        // Assert: only the 5 newest, in order, with the exam's numbers
        assertEquals(5, recent.size());
        assertEquals(7L, recent.getFirst().getId());
        assertEquals(3L, recent.getLast().getId());
        assertEquals(60, recent.getFirst().getCorrectAnswers());
        assertEquals(70, recent.getFirst().getTotalQuestions());
        assertEquals(86, recent.getFirst().getScore());   // 60 / 70 = 85.7 %
        assertEquals(now.minusDays(1), recent.getFirst().getCompletedAt());
    }

    @Test
    void recentExamsMarkPassedAndFailedExams() {
        // Arrange: newest exam has 60 of 70 (the pass mark), the one before 59 of 70
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(attemptQuestionRepository.findScoredMockExams(List.of(user)))
                .thenReturn(List.of(exam(2, 60, 1), exam(1, 59, 2)));

        // Act
        List<RecentExamResponse> recent = mockExamStatisticsService.getRecentExams(EMAIL);

        // Assert
        assertTrue(recent.get(0).isPassed());
        assertFalse(recent.get(1).isPassed());
    }

    @Test
    void savedResultStaysWhenThePassMarkChanges() {
        // Arrange: 60 of 70 was saved as passed; the pass mark is now 65
        mockExamStatisticsService = new MockExamStatisticsService(userRepository, attemptQuestionRepository,
                new ExamRules(70, 65, 60));
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(attemptQuestionRepository.findScoredMockExams(List.of(user))).thenReturn(List.of(
                new MockExamScore(2L, user.getId(), now.minusDays(1), true, 70L, 60L),
                new MockExamScore(1L, user.getId(), now.minusDays(2), null, 70L, 60L)));

        // Act
        List<RecentExamResponse> recent = mockExamStatisticsService.getRecentExams(EMAIL);

        // Assert: the saved result stays; an exam without one uses today's rules
        assertTrue(recent.get(0).isPassed());
        assertFalse(recent.get(1).isPassed());
    }

    @Test
    void recentExamsAreEmptyWithoutExams() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));

        assertTrue(mockExamStatisticsService.getRecentExams(EMAIL).isEmpty());
    }

    @Test
    void unknownUserIsNotFound() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> mockExamStatisticsService.getSummary(EMAIL));
    }
}
