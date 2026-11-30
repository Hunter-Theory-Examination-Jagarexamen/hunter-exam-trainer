import { describe, expect, it } from "vitest";
import { summarizeSubjects } from "../../utils/subjectSummary";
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

describe("summarizeSubjects", () => {
    it("picks the strongest and weakest among started subjects", () => {
        const summary = summarizeSubjects([
            subject(1, "Vapen", 40, 5),
            subject(2, "Viltvård", 80, 8),
            subject(3, "Ekologi", 20, 3),
        ]);

        expect(summary?.strongest.subjectName).toBe("Viltvård");
        expect(summary?.weakest?.subjectName).toBe("Ekologi");
    });

    it("ignores subjects that are not started or have no questions", () => {
        // Not started (0 %) and empty (0 questions) would otherwise be "weakest"
        const summary = summarizeSubjects([
            subject(1, "Vapen", 40, 5),
            subject(2, "Viltvård", 60, 6),
            subject(3, "Ej påbörjat", 0, 0),
            subject(4, "Tomt ämne", 0, 0, 0),
        ]);

        expect(summary?.strongest.subjectName).toBe("Viltvård");
        expect(summary?.weakest?.subjectName).toBe("Vapen");
    });

    it("has no weakest subject when only one subject is started", () => {
        const summary = summarizeSubjects([
            subject(1, "Vapen", 40, 5),
            subject(2, "Viltvård", 0, 0),
        ]);

        expect(summary?.strongest.subjectName).toBe("Vapen");
        expect(summary?.weakest).toBeUndefined();
    });

    it("never names the same subject twice when two are equal", () => {
        const summary = summarizeSubjects([
            subject(1, "Vapen", 50, 5),
            subject(2, "Viltvård", 50, 5),
        ]);

        expect(summary?.strongest.subjectName).toBe("Vapen");
        expect(summary?.weakest?.subjectName).toBe("Viltvård");
    });

    it("returns null when no subject is started", () => {
        expect(summarizeSubjects([subject(1, "Vapen", 0, 0)])).toBeNull();
        expect(summarizeSubjects([])).toBeNull();
    });
});
