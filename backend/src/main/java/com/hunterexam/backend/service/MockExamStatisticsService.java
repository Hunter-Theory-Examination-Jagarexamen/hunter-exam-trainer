package com.hunterexam.backend.service;

import com.hunterexam.backend.domain.ExamRules;
import com.hunterexam.backend.dto.RecentExamResponse;
import com.hunterexam.backend.dto.StatisticsSummaryResponse;
import com.hunterexam.backend.entity.User;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.AttemptQuestionRepository;
import com.hunterexam.backend.repository.UserRepository;
import com.hunterexam.backend.repository.projection.MockExamScore;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;


/**
 * The user's mock exam statistics: the summary (number of exams and the best
 * one) and the most recent exams. Both come from scored mock exams only (open
 * and late exams never produce a score). Question mastery is in
 * {@link StatisticsService}.
 */
@Service
public class MockExamStatisticsService {

    private final UserRepository userRepository;
    private final AttemptQuestionRepository attemptQuestionRepository;
    private final ExamRules examRules;

    public MockExamStatisticsService(
            UserRepository userRepository,
            AttemptQuestionRepository attemptQuestionRepository,
            ExamRules examRules
    ) {
        this.userRepository = userRepository;
        this.attemptQuestionRepository = attemptQuestionRepository;
        this.examRules = examRules;
    }

    /**
     * The number of scored mock exams and the best one.
     *
     * @param email user's email id
     * @return the summary; all zero without exams
     */
    public StatisticsSummaryResponse getSummary(String email) {

        User user = findUser(email);

        List<MockExamScore> exams = attemptQuestionRepository.findScoredMockExams(List.of(user));

        // The best exam is the one with the highest score (percentage), so an
        // exam with a different question count compares fairly. On a tie, the
        // newest (the list is newest first, and max keeps the first).
        Optional<MockExamScore> best = exams.stream()
                .max(Comparator.comparingLong(MockExamScore::score));

        return new StatisticsSummaryResponse(
                exams.size(),
                best.map(MockExamScore::correct).orElse(0L),
                best.map(MockExamScore::total).orElse(0L),
                best.map(exam -> exam.isPassed(examRules)).orElse(false)
        );
    }

    /**
     * The user's 5 most recent scored mock exams. The id is the exam's attempt id.
     * Pass/fail is the result saved when the exam was scored (see
     * {@link MockExamScore#isPassed}).
     *
     * @param email user's email id
     * @return the exams, newest first
     */
    public List<RecentExamResponse> getRecentExams(String email) {

        User user = findUser(email);

        // The query returns newest first.
        return attemptQuestionRepository.findScoredMockExams(List.of(user)).stream()
                .limit(5)
                .map(exam -> new RecentExamResponse(
                        exam.attemptId(),
                        exam.correct(),
                        exam.total(),
                        exam.score(),
                        exam.isPassed(examRules),
                        exam.finishedAt()
                ))
                .toList();
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }
}
