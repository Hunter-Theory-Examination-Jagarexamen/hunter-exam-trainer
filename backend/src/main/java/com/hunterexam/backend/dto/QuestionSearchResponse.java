package com.hunterexam.backend.dto;

import com.hunterexam.backend.entity.Question;

import java.util.List;

/**
 * One page of the admin's question search. The counts cover all pages, and
 * leave out the active/archived filter, so each filter can show its own number.
 *
 * @param questions     the questions on this page, with the correct answer
 * @param page          this page's number, starting at 0; the last page when
 *                      the request asked for a later one
 * @param totalPages    how many pages the search and the filter give; 0 when
 *                      nothing is found
 * @param allCount      questions found, active and archived together
 * @param activeCount   active questions found
 * @param archivedCount archived questions found
 */
public record QuestionSearchResponse(
        List<Question> questions,
        int page,
        int totalPages,
        long allCount,
        long activeCount,
        long archivedCount
) {
}
