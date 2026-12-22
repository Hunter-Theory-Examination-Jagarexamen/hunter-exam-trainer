package com.hunterexam.backend.dto;

import lombok.Getter;

/**
 * Response containing information about a hunter exam subject.
 * <p>
 * Includes the subject ID, name, description, number of active questions
 * (the ones participants get), number of archived questions, and whether it
 * is part of the mock exam.
 */
@Getter
public class SubjectResponse {

    private Long id;
    private String name;
    private String description;
    private long questionCount;
    private long archivedQuestionCount;
    private boolean includedInMockExam;

    public SubjectResponse(
            Long id,
            String name,
            String description,
            long questionCount,
            long archivedQuestionCount,
            boolean includedInMockExam
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.questionCount = questionCount;
        this.archivedQuestionCount = archivedQuestionCount;
        this.includedInMockExam = includedInMockExam;
    }
}
