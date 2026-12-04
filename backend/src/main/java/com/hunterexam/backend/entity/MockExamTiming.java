package com.hunterexam.backend.entity;

/**
 * Timing rules for a mock exam, in one place: used by the code that ends an
 * exam and by the queries that decide which of its answers count.
 */
public final class MockExamTiming {

    /** How long a mock exam lasts, from its stored start. */
    public static final long TIME_LIMIT_MINUTES = 60;

    /** Extra time after the limit, so a submit that arrives a little late still counts. */
    public static final long GRACE_MINUTES = 2;

    /**
     * An answer in a mock exam that ended without a result counts only if it
     * was given at most this many minutes after the exam's start.
     */
    public static final long ANSWER_WINDOW_MINUTES = TIME_LIMIT_MINUTES + GRACE_MINUTES;

    private MockExamTiming() {
        // Only constants; no instances.
    }
}
