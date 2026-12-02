import {describe, expect, it} from "vitest";
import type {TFunction} from "i18next";
import {toRecommendationView} from "../../../components/dashboard/recommendationView";
import type {SubjectPerformance} from "../../../types/subjectPerformance";

// The texts don't matter here, only where each card leads.
const t = ((key: string) => key) as unknown as TFunction;

const subject: SubjectPerformance = {
    subjectId: 3, subjectName: "Klövvilt", mastered: 0, total: 8, answered: 2, percentage: 0,
};

describe("toRecommendationView", () => {
    it.each([
        [{kind: "weakestSubject", subject} as const, "/practice/subjects/3"],
        [{kind: "newSubject", subject} as const, "/practice/subjects/3"],
        [{kind: "mockExam", neverTaken: true} as const, "/mockexam"],
        [{kind: "randomPractice"} as const, "/practice/random"],
    ])("the %o card leads to %s, an existing route", (card, path) => {
        expect(toRecommendationView(card, t).to).toBe(path);
    });
});
