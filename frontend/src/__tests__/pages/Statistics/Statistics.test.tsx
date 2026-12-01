// @vitest-environment jsdom
// Tests for src/pages/Statistics/Statistics.tsx (the summary, #193)

import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Statistics from "../../../pages/Statistics/Statistics";
import apiClient from "../../../api/apiClient.ts";

vi.mock("../../../api/apiClient.ts", () => ({
    default: vi.fn(),
}));

/** Answers each endpoint the page calls; the subjects are the test's input. */
function mockApi(subjects: unknown[]) {
    vi.mocked(apiClient).mockImplementation(async (url: string) => {
        if (url === "/api/statistics/subjects") return subjects;
        if (url === "/api/dashboard") {
            return { mockExams: 0, questionsAnswered: 0, averageScore: 0, bestScore: 0 };
        }
        return [];   // recent results, progress over time
    });
}

describe("Statistics summary", () => {
    it("says 'no results yet' when no subject is started", async () => {
        // Two subjects in the bank, neither started
        mockApi([
            { subjectId: 1, subjectName: "Vapen", mastered: 0, total: 4, answered: 0, percentage: 0 },
            { subjectId: 2, subjectName: "Viltvård", mastered: 0, total: 5, answered: 0, percentage: 0 },
        ]);

        render(<MemoryRouter><Statistics /></MemoryRouter>);

        expect(await screen.findByText("Inga övningsresultat ännu.")).toBeInTheDocument();
        expect(screen.queryByText("Starkaste ämne")).not.toBeInTheDocument();
    });

    it("names only a strongest subject when one subject is started", async () => {
        mockApi([
            { subjectId: 1, subjectName: "Vapen", mastered: 2, total: 4, answered: 3, percentage: 50 },
            { subjectId: 2, subjectName: "Viltvård", mastered: 0, total: 5, answered: 0, percentage: 0 },
        ]);

        render(<MemoryRouter><Statistics /></MemoryRouter>);

        expect(await screen.findByText("Starkaste ämne")).toBeInTheDocument();
        expect(screen.queryByText("Behöver förbättras")).not.toBeInTheDocument();
    });
});
