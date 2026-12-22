package com.hunterexam.backend.repository;

import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.entity.Subject;
import com.hunterexam.backend.repository.projection.QuestionCounts;
import com.hunterexam.backend.repository.projection.QuestionSubject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Tests the queries that pick questions for participants against a real (H2)
 * database: archived questions are left out of all of them.
 */
@DataJpaTest(showSql = false)
@ActiveProfiles("test")
class QuestionRepositoryTests {

    @Autowired QuestionRepository questions;
    @Autowired SubjectRepository subjects;

    private Subject hunting;
    private Question active;
    private Question archived;

    @BeforeEach
    void setUp() {
        hunting = saveSubject("Hunting-test", true);
        active = saveQuestion(hunting, null);
        archived = saveQuestion(hunting, LocalDateTime.now());
    }

    private Subject saveSubject(String name, boolean includedInMockExam) {
        Subject subject = new Subject();
        subject.setName(name);
        subject.setDescription(name);
        subject.setIncludedInMockExam(includedInMockExam);
        return subjects.saveAndFlush(subject);
    }

    private Question saveQuestion(Subject subject, LocalDateTime archivedAt) {
        Question question = new Question();
        question.setQuestionText("Question");
        question.setOptionA("A");
        question.setOptionB("B");
        question.setOptionC("C");
        question.setOptionD("D");
        question.setCorrectAnswer("A");
        question.setSubject(subject);
        question.setArchivedAt(archivedAt);
        return questions.saveAndFlush(question);
    }

    private static List<Long> ids(List<Question> found) {
        return found.stream().map(Question::getId).toList();
    }

    @Test
    void subjectPracticeQueryLeavesOutArchivedQuestions() {
        assertEquals(List.of(active.getId()), ids(questions.findActiveBySubjectId(hunting.getId())));
    }

    @Test
    void randomPracticeQueryLeavesOutArchivedQuestions() {
        assertEquals(List.of(new QuestionSubject(active.getId(), hunting.getId())),
                questions.findActiveQuestionSubjects());
    }

    @Test
    void mockExamQueryLeavesOutArchivedQuestionsAndExcludedSubjects() {
        saveQuestion(saveSubject("Introduction-test", false), null);

        assertEquals(List.of(active.getId()), questions.findMockExamQuestionIds());
    }

    @Test
    void findAllInOrderKeepsTheOrderOfTheIdsAndSkipsMissingOnes() {
        Question third = saveQuestion(hunting, null);
        long missing = third.getId() + 1000;

        assertEquals(List.of(third.getId(), active.getId(), archived.getId()),
                ids(questions.findAllInOrder(
                        List.of(third.getId(), missing, active.getId(), archived.getId()))));
    }

    @Test
    void adminQueryGivesNewestFirstWithArchivedQuestionsInTheirPlace() {
        Question third = saveQuestion(hunting, null);

        assertEquals(List.of(third.getId(), archived.getId(), active.getId()),
                ids(questions.findBySubjectIdOrderByIdDesc(hunting.getId())));
    }

    @Test
    void searchFindsMatchesInEverySubjectOrOnlyInTheChosenOne() {
        Question byText = saveQuestion(hunting, null);
        byText.setQuestionText("Hur känner du igen en RÄV?");
        Subject wildlife = saveSubject("Wildlife-test", true);
        Question byOption = saveQuestion(wildlife, null);
        byOption.setOptionC("Rävunge");
        questions.flush();
        PageRequest firstPage = PageRequest.of(0, 20);

        assertEquals(List.of(byOption.getId(), byText.getId()),
                ids(questions.search(null, "%räv%", null, firstPage)));
        assertEquals(List.of(byText.getId()),
                ids(questions.search(hunting.getId(), "%räv%", null, firstPage)));
    }

    @Test
    void searchCombinesSubjectTextAndArchivedFilter() {
        // The other two differ from the first in one way only.
        Question match = saveQuestion(hunting, LocalDateTime.now());
        match.setQuestionText("Räv");
        Question stillActive = saveQuestion(hunting, null);
        stillActive.setQuestionText("Räv");
        Question otherSubject = saveQuestion(saveSubject("Wildlife-test", true), LocalDateTime.now());
        otherSubject.setQuestionText("Räv");
        questions.flush();
        PageRequest firstPage = PageRequest.of(0, 20);

        // The archived question from setUp has another text, so it is left out too.
        assertEquals(List.of(match.getId()),
                ids(questions.search(hunting.getId(), "%räv%", true, firstPage)));
        assertEquals(List.of(stillActive.getId()),
                ids(questions.search(hunting.getId(), "%räv%", false, firstPage)));
    }

    @Test
    void searchCountsFollowTheSubjectAndTheText() {
        Question fox = saveQuestion(saveSubject("Wildlife-test", true), LocalDateTime.now());
        fox.setQuestionText("Räv");
        questions.flush();

        // Everything: the two questions from setUp and the fox.
        QuestionCounts all = questions.countSearch(null, "%");
        assertEquals(new QuestionCounts(3, 2), all);
        assertEquals(1, all.active());

        assertEquals(new QuestionCounts(2, 1), questions.countSearch(hunting.getId(), "%"));
        assertEquals(new QuestionCounts(1, 1), questions.countSearch(null, "%räv%"));
        assertEquals(new QuestionCounts(0, 0), questions.countSearch(hunting.getId(), "%räv%"));
    }

    @Test
    void searchGivesOnePageAtATimeNewestFirst() {
        Question third = saveQuestion(hunting, null);

        assertEquals(List.of(third.getId(), archived.getId()),
                ids(questions.search(null, "%", null, PageRequest.of(0, 2))));
        assertEquals(List.of(active.getId()),
                ids(questions.search(null, "%", null, PageRequest.of(1, 2))));
    }

    @Test
    void countsActiveAndArchivedQuestionsSeparately() {
        saveQuestion(hunting, null);

        assertEquals(2, questions.countActiveBySubjectId(hunting.getId()));
        assertEquals(1, questions.countBySubjectIdAndArchivedAtIsNotNull(hunting.getId()));
    }

    @Test
    void restoredQuestionIsPickedAgain() {
        archived.setArchivedAt(null);
        questions.saveAndFlush(archived);

        assertEquals(2, questions.findActiveBySubjectId(hunting.getId()).size());
    }
}
