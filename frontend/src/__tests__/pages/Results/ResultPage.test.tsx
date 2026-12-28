// Tests for src/pages/Results/ResultPage.tsx (the mock exam result page).

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient from "../../../api/apiClient";
import ResultPage from "../../../pages/Results/ResultPage";

vi.mock("../../../api/apiClient", () => ({ default: vi.fn() }));

const result = { score: 86, correctAnswers: 60, incorrectAnswers: 8, unanswered: 2, totalQuestions: 70 };

const renderResult = (state?: object) =>
    render(<MemoryRouter initialEntries={[{ pathname: "/result", state }]}><ResultPage /></MemoryRouter>);

beforeEach(() => vi.resetAllMocks());

describe("Result page feedback", () => {
    it("lets the user send feedback about the exam, without a question", async () => {
        vi.mocked(apiClient).mockResolvedValue("");
        renderResult(result);

        await userEvent.click(screen.getByRole("button", { name: "Ge feedback om provet" }));
        await userEvent.type(screen.getByLabelText("Ditt meddelande"), "Fråga 12 var otydlig");
        await userEvent.click(screen.getByRole("button", { name: "Skicka" }));

        expect(JSON.parse(vi.mocked(apiClient).mock.lastCall![1]!.body as string))
            .toEqual({ type: "APP", text: "Fråga 12 var otydlig" });
    });

    it("offers no feedback button when there is no result to show", () => {
        renderResult();
        expect(screen.queryByRole("button", { name: "Ge feedback om provet" })).not.toBeInTheDocument();
    });

    it("reports the right question from the bookmarked list", async () => {
        vi.mocked(apiClient).mockResolvedValue("");
        renderResult({
            ...result,
            passed: true,
            bookmarkedQuestions: [
                { id: 11, questionText: "Första frågan", optionA: "A", optionB: "B", optionC: "C", optionD: "D" },
                { id: 22, questionText: "Andra frågan", optionA: "A", optionB: "B", optionC: "C", optionD: "D" },
            ],
        });

        expect(screen.getByText("Frågor du bokmärkte")).toBeInTheDocument();
        await userEvent.click(screen.getAllByRole("button", { name: "Rapportera fel i frågan" })[1]);
        await userEvent.type(screen.getByLabelText("Ditt meddelande"), "Fel svar");
        await userEvent.click(screen.getByRole("button", { name: "Skicka" }));

        expect(JSON.parse(vi.mocked(apiClient).mock.lastCall![1]!.body as string))
            .toEqual({ type: "QUESTION", text: "Fel svar", questionId: 22 });
    });
});

describe("Result page way on", () => {
    it("has a button that goes back to Hem", async () => {
        render(
            <MemoryRouter initialEntries={[{ pathname: "/result", state: result }]}>
                <Routes>
                    <Route path="/result" element={<ResultPage />} />
                    <Route path="/dashboard" element={<p>Hem page</p>} />
                </Routes>
            </MemoryRouter>
        );

        await userEvent.click(screen.getByRole("button", { name: "Tillbaka till Hem" }));

        expect(screen.getByText("Hem page")).toBeInTheDocument();
    });
});
