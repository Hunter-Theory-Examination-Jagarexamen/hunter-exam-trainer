package com.hunterexam.backend.repository;

import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.repository.projection.QuestionCounts;
import com.hunterexam.backend.repository.projection.QuestionSubject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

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

    /**
     * The same rule as {@link #ACTIVE}, for queries over answers, where
     * {@code q} is the answer and not the question.
     */
    String ANSWERED_QUESTION_ACTIVE = " q.question.archivedAt IS NULL ";

    /**
     * Which questions the admin's search finds, as a JPQL condition, before the
     * active/archived filter. The list and its counts both use it, so they
     * can't drift apart.
     * <p>
     * The query must name the question {@code q} and have the parameters
     * {@code subjectId} and {@code pattern}, see {@link #search}.
     */
    String MATCHES_SEARCH = """
            (:subjectId IS NULL OR q.subject.id = :subjectId)
              AND (CAST(q.id AS string) LIKE :pattern ESCAPE '!'
                OR LOWER(q.questionText) LIKE :pattern ESCAPE '!'
                OR LOWER(q.optionA) LIKE :pattern ESCAPE '!'
                OR LOWER(q.optionB) LIKE :pattern ESCAPE '!'
                OR LOWER(q.optionC) LIKE :pattern ESCAPE '!'
                OR LOWER(q.optionD) LIKE :pattern ESCAPE '!'
                OR LOWER(q.explanation) LIKE :pattern ESCAPE '!')
            """;

    /**
     * Every question in the subject, archived ones included, for the admin
     * pages. Newest first, so a question just added is easy to find again.
     */
    List<Question> findBySubjectIdOrderByIdDesc(Long subjectId);

    /**
     * One page of the admin's question search, newest first. Looks in the
     * question's number, text, options and explanation.
     *
     * @param subjectId the subject to search in, or {@code null} for all subjects
     * @param pattern   a LIKE pattern in lower case, e.g. {@code %räv%}; {@code %}
     *                  matches every question. A {@code %}, {@code _} or {@code !}
     *                  from the user's own text needs a {@code !} in front of it.
     * @param archived  {@code true} for archived questions only, {@code false} for
     *                  active ones only ({@link #ACTIVE}), {@code null} for both
     * @param pageable  which page, and how many questions on it
     */
    @Query("""
            SELECT q FROM Question q
            JOIN FETCH q.subject
            WHERE
            """ + MATCHES_SEARCH + """
              AND (:archived IS NULL
                OR (:archived = TRUE AND q.archivedAt IS NOT NULL)
                OR (:archived = FALSE AND""" + ACTIVE + """
            ))
            ORDER BY q.id DESC
            """)
    List<Question> search(
            @Param("subjectId") Long subjectId,
            @Param("pattern") String pattern,
            @Param("archived") Boolean archived,
            Pageable pageable
    );

    /**
     * How many questions {@link #search} finds with this subject and pattern,
     * on all pages together: in total, and how many of them are archived.
     */
    @Query("""
            SELECT new com.hunterexam.backend.repository.projection.QuestionCounts(
                COUNT(q), COUNT(q.archivedAt))
            FROM Question q
            WHERE
            """ + MATCHES_SEARCH)
    QuestionCounts countSearch(@Param("subjectId") Long subjectId, @Param("pattern") String pattern);

    /** The number of active questions ({@link #ACTIVE}) in the whole bank. */
    @Query("SELECT COUNT(q) FROM Question q WHERE" + ACTIVE)
    long countActive();

    /** The number of active questions ({@link #ACTIVE}) in one subject. */
    @Query("SELECT COUNT(q) FROM Question q WHERE q.subject.id = :subjectId AND" + ACTIVE)
    long countActiveBySubjectId(@Param("subjectId") Long subjectId);

    /** The number of archived questions in one subject, for the admin pages. */
    long countBySubjectIdAndArchivedAtIsNotNull(Long subjectId);

    /** The subject's active questions ({@link #ACTIVE}), for subject practice. */
    @Query("""
            SELECT q FROM Question q
            WHERE q.subject.id = :subjectId
              AND """ + ACTIVE)
    List<Question> findActiveBySubjectId(@Param("subjectId") Long subjectId);

    /**
     * The id and subject id of every active question, for random practice,
     * which picks evenly from the subjects. Only ids, so the whole bank isn't
     * loaded to pick one round; see {@link #findAllInOrder}.
     */
    @Query("""
            SELECT new com.hunterexam.backend.repository.projection.QuestionSubject(
                q.id, q.subject.id)
            FROM Question q
            WHERE""" + ACTIVE)
    List<QuestionSubject> findActiveQuestionSubjects();

    /**
     * The ids of every question a mock exam can pick: active, and in a
     * subject that is part of the mock exam. Only ids, so the whole bank
     * isn't loaded to pick one exam's questions; see {@link #findAllInOrder}.
     */
    @Query("""
            SELECT q.id FROM Question q
            WHERE q.subject.includedInMockExam = true
              AND """ + ACTIVE)
    List<Long> findMockExamQuestionIds();

    /**
     * Loads the questions with these ids, in the order of the ids: the second
     * step after a round's ids have been picked. {@code findAllById} returns
     * them in any order, which would undo a shuffle.
     *
     * @param ids the picked questions' ids, without duplicates
     * @return the questions in the same order; an id that no longer exists is
     * left out
     */
    default List<Question> findAllInOrder(List<Long> ids) {
        Map<Long, Question> byId = findAllById(ids).stream()
                .collect(Collectors.toMap(Question::getId, question -> question));
        return ids.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .toList();
    }
}
