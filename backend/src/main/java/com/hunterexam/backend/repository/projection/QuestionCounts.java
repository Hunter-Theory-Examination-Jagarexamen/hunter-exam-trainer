package com.hunterexam.backend.repository.projection;

/** How many questions a search found, and how many of those are archived. */
public record QuestionCounts(long total, long archived) {

    public long active() {
        return total - archived;
    }
}
