import { describe, expect, it } from "vitest";
import { pickRecommendations } from "../../utils/recommendations";
import type { SubjectPerformance } from "../../types/subjectPerformance";

/** One subject row as the API sends it. */
const subject = (
    subjectId: number,
    subjectName: string,
    percentage: number,
    answered: number,
    total = 10,
): SubjectPerformance => ({
    subjectId,
    subjectName,
    mastered: Math.round((percentage * total) / 100),
    total,
    answered,
    percentage,
});

const NOW = new Date("2026-12-02T12:00:00Z");
const DAYS_AGO = (days: number) =>
    new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

describe("pickRecommendations", () => {
    it("suggests the weakest started subject", () => {
        const cards = pickRecommendations(
            [subject(1, "Vapen", 60, 6), subject(2, "Klövvilt", 30, 4), subject(3, "Ekologi", 80, 8)],
            DAYS_AGO(1),
            NOW,
        );

        expect(cards[0]).toEqual({ kind: "weakestSubject", subject: expect.objectContaining({ subjectName: "Klövvilt" }) });
    });

    it("suggests the first subject not started yet, skipping empty subjects", () => {
        const cards = pickRecommendations(
            [subject(1, "Vapen", 60, 6), subject(2, "Tom", 0, 0, 0), subject(3, "Fåglar", 0, 0)],
            DAYS_AGO(1),
            NOW,
        );

        expect(cards).toContainEqual({ kind: "newSubject", subject: expect.objectContaining({ subjectName: "Fåglar" }) });
    });

    it("suggests a mock exam when the latest is a week old, not when it is recent", () => {
        const subjects = [subject(1, "Vapen", 60, 6), subject(2, "Fåglar", 0, 0)];

        expect(pickRecommendations(subjects, DAYS_AGO(7), NOW))
            .toContainEqual({ kind: "mockExam", neverTaken: false });
        expect(pickRecommendations(subjects, DAYS_AGO(6), NOW))
            .not.toContainEqual(expect.objectContaining({ kind: "mockExam" }));
    });

    it("gives a new learner a first subject and a first mock exam", () => {
        const cards = pickRecommendations([subject(1, "Introduktion", 0, 0), subject(2, "Vapen", 0, 0)], undefined, NOW);

        expect(cards).toEqual([
            { kind: "newSubject", subject: expect.objectContaining({ subjectName: "Introduktion" }) },
            { kind: "mockExam", neverTaken: true },
        ]);
    });

    it("falls back to random practice when only one card is left", () => {
        const cards = pickRecommendations([subject(1, "Vapen", 60, 6), subject(2, "Fåglar", 40, 3)], DAYS_AGO(1), NOW);

        expect(cards.map((card) => card.kind)).toEqual(["weakestSubject", "randomPractice"]);
    });
});
