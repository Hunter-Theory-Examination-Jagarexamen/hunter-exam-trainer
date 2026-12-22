package com.hunterexam.backend.repository;

import com.hunterexam.backend.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    /**
     * The one rule for which questions are in use, as a JPQL condition: a
     * question is active until an admin archives it. Every query that picks
     * or counts questions for participants uses this condition, so practice,
     * mock exams and statistics can't drift apart.
     * <p>
     * The query must name the question {@code q}. Starts and ends with a
     * space, because a text block drops the space before its closing quotes.
     */
    String ACTIVE = " q.archivedAt IS NULL ";

    List<Question> findBySubjectId(Long subjectId);

    long countBySubjectId(Long subjectId);

    /**
     * Every question with its subject loaded in the same query, for random
     * practice, which groups the whole bank by subject. Without the
     * {@code JOIN FETCH} each question would load its subject separately.
     */
    @Query("SELECT q FROM Question q JOIN FETCH q.subject")
    List<Question> findAllWithSubject();

    /** The subject's active questions ({@link #ACTIVE}), for subject practice. */
    @Query("""
            SELECT q FROM Question q
            WHERE q.subject.id = :subjectId
              AND """ + ACTIVE)
    List<Question> findActiveBySubjectId(@Param("subjectId") Long subjectId);

    /**
     * Every active question with its subject loaded in the same query, for
     * random practice, which groups the bank by subject. Without the
     * {@code JOIN FETCH} each question would load its subject separately.
     */
    @Query("SELECT q FROM Question q JOIN FETCH q.subject WHERE" + ACTIVE)
    List<Question> findActiveWithSubject();

    /**
     * The ids of every question a mock exam can pick: active, and in a
     * subject that is part of the mock exam. Only ids, so the whole bank
     * isn't loaded to pick one exam's questions.
     */
    @Query("""
            SELECT q.id FROM Question q
            WHERE q.subject.includedInMockExam = true
              AND """ + ACTIVE)
    List<Long> findMockExamQuestionIds();
}
