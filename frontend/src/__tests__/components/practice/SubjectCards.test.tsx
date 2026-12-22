// Tests for src/components/practice/SubjectCards.tsx (the subjects on the Quiz page).

import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import apiClient from "../../../api/apiClient.ts";
import SubjectCards from "../../../components/practice/SubjectCards";

vi.mock("../../../api/apiClient.ts", () => ({ default: vi.fn() }));

it("shows only subjects that have active questions", async () => {
    vi.mocked(apiClient).mockResolvedValue([
        { id: 1, name: "Jaktetik", description: "", questionCount: 6, archivedQuestionCount: 1, includedInMockExam: true },
        { id: 2, name: "Ekologi", description: "", questionCount: 0, archivedQuestionCount: 7, includedInMockExam: true },
    ]);

    render(<MemoryRouter><SubjectCards /></MemoryRouter>);

    expect(await screen.findByRole("heading", { name: "Jaktetik" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ekologi" })).not.toBeInTheDocument();
});
