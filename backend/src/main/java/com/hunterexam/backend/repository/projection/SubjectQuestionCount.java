package com.hunterexam.backend.repository.projection;

/**
 * A subject and how many active (not archived) questions it holds.
 * <p>
 * The question count is the denominator of the per-subject mastery
 * percentage: the questions in use now, whether or not the student has
 * answered them.
 *
 * @param subjectId     the subject
 * @param subjectName   its name
 * @param questionCount active questions in the subject right now (0 if it has none)
 */
public record SubjectQuestionCount(Long subjectId, String subjectName, Long questionCount) {}
