package com.hunterexam.backend.repository;

import com.hunterexam.backend.entity.Subject;
import com.hunterexam.backend.repository.projection.SubjectQuestionCount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface SubjectRepository extends JpaRepository<Subject, Long> {

    /**
     * Every subject with its number of active questions, oldest subject first — the
     * order the statistics list them in, so a participant and a course leader
     * always see the same rows in the same order. {@code LEFT JOIN} keeps
     * subjects without questions (count 0); a plain join would leave them out.
     * The active rule is part of the join for the same reason: in a
     * {@code WHERE} it would remove subjects with only archived questions.
     */
    @Query("""
            SELECT new com.hunterexam.backend.repository.projection.SubjectQuestionCount(
                s.id, s.name, COUNT(q))
            FROM Subject s LEFT JOIN Question q ON q.subject = s
              AND """ + QuestionRepository.ACTIVE + """
            GROUP BY s.id, s.name
            ORDER BY s.id
            """)
    List<SubjectQuestionCount> findQuestionCounts();
}
