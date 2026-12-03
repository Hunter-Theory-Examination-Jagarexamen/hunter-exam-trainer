import type { ExamQuestion } from "./examQuestion.ts";

/** A submitted mock exam's result, as the backend sends it. */
export interface ExamResult {
    score: number;
    correctAnswers: number;
    incorrectAnswers: number;
    unanswered: number;
    totalQuestions: number;
    passed: boolean;
}

/** What the result page gets: the result plus the bookmarked questions. */
export interface ResultData extends ExamResult {
    bookmarkedQuestions?: ExamQuestion[];
}
