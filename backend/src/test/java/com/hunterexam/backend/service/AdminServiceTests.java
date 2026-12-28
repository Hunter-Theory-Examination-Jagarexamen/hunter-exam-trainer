package com.hunterexam.backend.service;

import com.hunterexam.backend.domain.ExamRules;
import com.hunterexam.backend.dto.SubjectPerformanceResponse;
import com.hunterexam.backend.dto.UserProgressResponse;
import com.hunterexam.backend.dto.UserSummaryResponse;
import com.hunterexam.backend.entity.Role;
import com.hunterexam.backend.entity.User;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.AttemptQuestionRepository;
import com.hunterexam.backend.repository.FeedbackRepository;
import com.hunterexam.backend.repository.UserRepository;
import com.hunterexam.backend.repository.projection.LastAnswer;
import com.hunterexam.backend.repository.projection.MockExamScore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTests {

    @Mock UserRepository userRepository;
    @Mock AttemptQuestionRepository attemptQuestionRepository;
    @Mock FeedbackRepository feedbackRepository;
    @Mock StatisticsService statisticsService;

    private AdminService adminService;
    private User participant;

    @BeforeEach
    void setUp() {
        adminService = new AdminService(userRepository, attemptQuestionRepository,
                feedbackRepository, statisticsService, new ExamRules(70, 60, 60));
        participant = new User();
        participant.setId(1L);
        participant.setFullName("Test Participant");
        participant.setEmail("participant@test.com");
        participant.setRole(Role.PARTICIPANT);
        participant.setCreatedAt(LocalDateTime.now().minusDays(30));
        // These tests are about aggregation, so the participant shares everything;
        // the private-by-default behaviour and the filtering itself are
        // covered by the tests at the bottom of this class and by
        // ResultSharingIntegrationTests.
        participant.setShareSubjectStatistics(true);
        participant.setShareMockExamResults(true);
    }

    /** One scored mock exam of the participant, as the grouped query returns it. */
    private MockExamScore exam(long correct, long total, LocalDateTime at) {
        return new MockExamScore(100L, participant.getId(), at, null, total, correct);
    }

    /** One subject's question-mastery row, as the shared calculation returns it. */
    private SubjectPerformanceResponse mastery(long subjectId, String name,
                                               long mastered, long total) {
        return new SubjectPerformanceResponse(subjectId, name, mastered, total,
                mastered, mastered * 100 / Math.max(total, 1));
    }

    /** The participant's latest counted answer, as the grouped query returns it. */
    private List<LastAnswer> lastAnswer(LocalDateTime at) {
        return List.of(new LastAnswer(participant.getId(), at));
    }

    private User user(long id, String fullName, Role role) {
        User u = new User();
        u.setId(id);
        u.setFullName(fullName);
        u.setRole(role);
        return u;
    }

    @Test
    void participantWithNoResultsShowsEmptyState() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));

        UserProgressResponse lr = adminService.getUserProgress(1L);
        assertEquals(0, lr.mockExams().count());
        assertNull(lr.mockExams().latestScore());
        assertNull(lr.mockExams().bestScore());
        assertNull(lr.mockExams().latestPassed());
        assertNull(lr.lastActivityAt());
        assertTrue(lr.subjectPerformances().isEmpty());
    }

    @Test
    void participantWithOnlyMockExamsShowsExamsAndLastActivity() {
        LocalDateTime examTime = LocalDateTime.now().minusDays(2);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findScoredMockExams(List.of(participant)))
                .thenReturn(List.of(
                        exam(62, 70, examTime),
                        exam(55, 70, examTime.minusDays(5))
                ));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertEquals(2, lr.mockExams().count());
        assertEquals(89, lr.mockExams().latestScore());
        assertEquals(89, lr.mockExams().bestScore());
        assertEquals(examTime, lr.mockExams().latestAt());
        assertTrue(lr.mockExams().latestPassed());
        assertEquals(examTime, lr.lastActivityAt());
        assertTrue(lr.subjectPerformances().isEmpty());
    }

    @Test
    void participantWithOnlyPracticeShowsPracticeAndLastActivity() {
        LocalDateTime practiceTime = LocalDateTime.now().minusDays(1);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findLastCountedAnswers(List.of(participant)))
                .thenReturn(lastAnswer(practiceTime));
        when(statisticsService.subjectMasteryFor(participant))
                .thenReturn(List.of(mastery(3L, "Ekologi", 8, 10)));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertEquals(0, lr.mockExams().count());
        assertNull(lr.mockExams().latestScore());
        assertEquals(practiceTime, lr.lastActivityAt());
        assertEquals(1, lr.subjectPerformances().size());
        assertEquals("Ekologi", lr.subjectPerformances().getFirst().getSubjectName());
        assertEquals(80, lr.subjectPerformances().getFirst().getPercentage());
        assertEquals(8, lr.subjectPerformances().getFirst().getMastered());
        assertEquals(10, lr.subjectPerformances().getFirst().getTotal());
    }

    @Test
    void participantWithBothShowsLatestActivity() {
        LocalDateTime practiceTime = LocalDateTime.now().minusDays(5);
        LocalDateTime examTime = LocalDateTime.now().minusDays(1);  // more recent
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findScoredMockExams(List.of(participant)))
                .thenReturn(List.of(exam(62, 70, examTime)));
        when(attemptQuestionRepository.findLastCountedAnswers(List.of(participant)))
                .thenReturn(lastAnswer(practiceTime));
        when(statisticsService.subjectMasteryFor(participant))
                .thenReturn(List.of(mastery(3L, "Ekologi", 7, 10)));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertEquals(1, lr.mockExams().count());
        assertEquals(89, lr.mockExams().latestScore());
        assertEquals(examTime, lr.lastActivityAt());  // should pick the newer exam, not practice
        assertEquals(1, lr.subjectPerformances().size());
    }

    @Test
    void latestExamBelowPassThresholdFails() {
        LocalDateTime examTime = LocalDateTime.now();
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findScoredMockExams(List.of(participant)))
                .thenReturn(List.of(exam(59, 70, examTime)));  // 59/70 = 84%

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertFalse(lr.mockExams().latestPassed());
    }

    @Test
    void subjectsAreSortedWeakestFirstWithQuestionlessSubjectsLast() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(statisticsService.subjectMasteryFor(participant)).thenReturn(List.of(
                mastery(3L, "Ekologi", 18, 20),    // 90 %
                mastery(4L, "Vapen", 4, 10),       // 40 %
                mastery(5L, "Ny", 0, 0)));         // nothing to master yet

        UserProgressResponse lr = adminService.getUserProgress(1L);

        // Weakest mastery first, and a subject without questions comes last —
        // it cannot be "weakest" when there is nothing to master.
        assertEquals("Vapen", lr.subjectPerformances().get(0).getSubjectName());
        assertEquals(40, lr.subjectPerformances().get(0).getPercentage());
        assertEquals(90, lr.subjectPerformances().get(1).getPercentage());
        assertEquals("Ny", lr.subjectPerformances().get(2).getSubjectName());
        assertEquals(0, lr.subjectPerformances().get(2).getTotal());
    }

    @Test
    void latestAndBestMockExamCanDiffer() {
        // The query returns exams newest first
        LocalDateTime now = LocalDateTime.now();
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findScoredMockExams(List.of(participant))).thenReturn(List.of(
                exam(50, 70, now.minusDays(1)),    // latest: 71 %
                exam(63, 70, now.minusDays(3))));  // best: 90 %

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertEquals(2, lr.mockExams().count());
        assertEquals(71, lr.mockExams().latestScore());
        assertEquals(90, lr.mockExams().bestScore());
        assertFalse(lr.mockExams().latestPassed());   // 50 of 70
    }

    // ----- Sharing choices: hidden results never reach the response -----

    @Test
    void hiddenSubjectStatisticsAreNotReturnedNorQueried() {
        participant.setShareSubjectStatistics(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertNull(lr.subjectPerformances());
        // Not even an empty stand-in that could be read as "no answers", and
        // the mastery calculation itself is never run for a hidden category.
        verify(attemptQuestionRepository, never()).findLastCountedAnswers(any());
        verify(statisticsService, never()).subjectMasteryFor(any());
    }

    @Test
    void hiddenMockExamsAreNotReturnedNorQueried() {
        participant.setShareMockExamResults(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertNull(lr.mockExams());
        verify(attemptQuestionRepository, never()).findScoredMockExams(any());
    }

    @Test
    void partiallySharedProgressShowsOnlyTheSharedCategory() {
        participant.setShareMockExamResults(false);
        LocalDateTime practiceTime = LocalDateTime.now().minusDays(1);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));
        when(attemptQuestionRepository.findLastCountedAnswers(List.of(participant)))
                .thenReturn(lastAnswer(practiceTime));
        when(statisticsService.subjectMasteryFor(participant))
                .thenReturn(List.of(mastery(3L, "Ekologi", 8, 10)));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertEquals(1, lr.subjectPerformances().size());
        assertEquals(80, lr.subjectPerformances().getFirst().getPercentage());
        assertNull(lr.mockExams());
        assertEquals(practiceTime, lr.lastActivityAt());   // only from the shared category
        verify(attemptQuestionRepository, never()).findScoredMockExams(any());
    }

    @Test
    void nothingSharedMeansNoResultsAndNoLastActivity() {
        participant.setShareSubjectStatistics(false);
        participant.setShareMockExamResults(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(participant));

        UserProgressResponse lr = adminService.getUserProgress(1L);

        assertNull(lr.subjectPerformances());
        assertNull(lr.mockExams());
        assertNull(lr.lastActivityAt());
        verifyNoInteractions(attemptQuestionRepository);
        verify(statisticsService, never()).subjectMasteryFor(any());
    }

    @Test
    void newAccountsArePrivateByDefault() {
        User fresh = new User();

        assertFalse(fresh.isShareSubjectStatistics());
        assertFalse(fresh.isShareMockExamResults());
    }

    @Test
    void unknownUserIdThrowsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> adminService.getUserProgress(99L));
    }

    @Test
    void userListShowsAdminsFirstThenParticipantsByName() {
        User admin = user(5L, "Zara Admin", Role.ADMIN);
        User bertil = user(2L, "bertil Participant", Role.PARTICIPANT);   // lower case: sorting ignores case
        when(userRepository.findAll()).thenReturn(List.of(participant, admin, bertil));

        List<UserSummaryResponse> result = adminService.getUsers();

        assertEquals(List.of(
                new UserSummaryResponse(5L, "Zara Admin", Role.ADMIN),
                new UserSummaryResponse(2L, "bertil Participant", Role.PARTICIPANT),
                new UserSummaryResponse(1L, "Test Participant", Role.PARTICIPANT)
        ), result);
    }

    @Test
    void userListIsEmptyWithNoUsers() {
        when(userRepository.findAll()).thenReturn(List.of());

        assertTrue(adminService.getUsers().isEmpty());
    }

    @Test
    void statsCountUnhandledFeedback() {
        when(feedbackRepository.countByHandledFalse()).thenReturn(3L);

        assertEquals(3L, adminService.getStats().unhandledFeedbackCount());
    }
}
