package com.hunterexam.backend.repository.projection;

/**
 * Which subject a question belongs to, as ids only: enough to pick a round's
 * questions evenly from the subjects without loading the questions.
 *
 * @param questionId the question
 * @param subjectId  its subject
 */
public record QuestionSubject(Long questionId, Long subjectId) {
}
