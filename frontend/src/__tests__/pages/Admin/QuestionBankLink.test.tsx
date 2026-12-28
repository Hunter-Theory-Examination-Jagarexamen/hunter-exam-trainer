// Tests for showing a question from a link: /admin/questions?question=<id>
// (used by the feedback page for a reported question).

import {beforeEach, describe, expect, it, vi} from "vitest";
import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {MemoryRouter} from "react-router-dom";
import apiClient from "../../../api/apiClient";
import QuestionBankPage from "../../../pages/Admin/QuestionBankPage";
import type {Question} from "../../../types/question";
import {fakeQuestionBank} from "../../fakeQuestionBank";

vi.mock("../../../api/apiClient", () => ({default: vi.fn()}));

const subjects = [{id: 1, name: "Safety", description: "Safety"}, {id: 3, name: "Wildlife", description: "Wildlife"}];
// 25 questions, 20-44. The linked one (20) is the oldest, so it isn't on the list's first page.
const questions: Question[] = Array.from({length: 25}, (_, i) => ({
    id: 20 + i, questionText: `Fråga nummer ${20 + i}?`, optionA: "Älg", optionB: "Rådjur",
    optionC: "Räv", optionD: "Björn", correctAnswer: "B", explanation: "", subject: subjects[1]}));

const renderAt = (url: string) =>
    render(<MemoryRouter initialEntries={[url]}><QuestionBankPage /></MemoryRouter>);

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiClient).mockImplementation(fakeQuestionBank(subjects, questions));
});

describe("Question Bank opened from a link", () => {
    it("shows only the linked question, and the whole list on request", async () => {
        renderAt("/admin/questions?question=20");

        expect(await screen.findByRole("heading", {name: "#20: Fråga nummer 20?"})).toBeInTheDocument();
        expect(screen.getAllByRole("article")).toHaveLength(1);
        expect(screen.getByText("Visar bara fråga 20.")).toBeInTheDocument();
        expect(screen.queryByLabelText("Frågetext (obligatoriskt)")).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", {name: "Visa alla frågor"}));
        expect(await screen.findByRole("heading", {name: "#44: Fråga nummer 44?"})).toBeInTheDocument();
        expect(screen.getAllByRole("article")).toHaveLength(20);
    });

    it("stays at the linked question when it is edited or archived", async () => {
        renderAt("/admin/questions?question=20");

        await userEvent.click(await screen.findByRole("button", {name: "Arkivera fråga 20"}));
        expect(await screen.findByText("Arkiverad.")).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", {name: "Redigera fråga 20"}));
        await userEvent.type(screen.getByLabelText("Förklaring (valfritt)"), "Ny förklaring");
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(await screen.findByText("Ny förklaring", {exact: false})).toBeInTheDocument();
        expect(screen.getAllByRole("article")).toHaveLength(1);
    });

    it("shows the whole list after the linked question is deleted", async () => {
        renderAt("/admin/questions?question=20");

        await userEvent.click(await screen.findByRole("button", {name: "Ta bort fråga 20"}));
        await userEvent.click(screen.getByRole("button", {name: "Ta bort fråga"}));
        expect(await screen.findByText("Fråga #20 har tagits bort.")).toBeInTheDocument();
        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(20));
    });

    it("says so when the linked question can't be found, and shows the whole list", async () => {
        renderAt("/admin/questions?question=99");

        expect(await screen.findByRole("alert")).toHaveTextContent("Kan inte hitta fråga 99.");
        expect(await screen.findByRole("heading", {name: "#44: Fråga nummer 44?"})).toBeInTheDocument();
    });

    it("gives a try-again message for other errors", async () => {
        const bank = fakeQuestionBank(subjects, questions);
        vi.mocked(apiClient).mockImplementation((async (endpoint: string) => {
            if (endpoint === "/api/admin/questions/20") throw Object.assign(new Error("boom"), {status: 500});
            return bank(endpoint);
        }) as typeof apiClient);
        renderAt("/admin/questions?question=20");

        expect(await screen.findByRole("alert")).toHaveTextContent("Det gick inte att öppna fråga 20. Försök igen.");
    });
});
