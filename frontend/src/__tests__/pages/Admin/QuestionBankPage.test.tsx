import {MemoryRouter} from "react-router-dom";
import {beforeEach, describe, expect, it, vi} from "vitest";
import {act, render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuestionBankPage from "../../../pages/Admin/QuestionBankPage";
import apiClient from "../../../api/apiClient";
import type {Question} from "../../../types/question";
import {fakeQuestionBank} from "../../fakeQuestionBank";

vi.mock("../../../api/apiClient", () => ({default: vi.fn()}));

const subjects = [
    {id: 1, name: "Safety", description: "Safety"},
    {id: 2, name: "Wildlife", description: "Wildlife"},
];
// Questions 1-101 in Safety and 102 in Wildlife. The newest (highest number) comes first.
const questions: Question[] = Array.from({length: 102}, (_, index) => ({
    id: index + 1, questionText: index < 101 ? `Safety question ${index + 1}?` : "Identify wildlife?",
    optionA: "Safe answer", optionB: "Second answer", optionC: "Third answer", optionD: "Fourth answer",
    correctAnswer: "A", explanation: "Keep a safe distance.", subject: subjects[index < 101 ? 0 : 1],
}));

const show = () => render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
const subjectSelect = () => screen.getByRole("combobox", {name: "Ämne"});
const searches = () => vi.mocked(apiClient).mock.calls.map(([endpoint]) => endpoint)
    .filter(endpoint => endpoint === "/api/admin/questions" || endpoint.startsWith("/api/admin/questions?"));

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiClient).mockImplementation(fakeQuestionBank(subjects, questions));
});

describe("Admin question bank", () => {
    it("starts with all subjects, shows each question's subject and answer, and loads one page at a time", async () => {
        show();

        const newest = await screen.findByRole("heading", {name: "#102: Identify wildlife?"});
        expect(newest.closest("article")).toHaveTextContent("Ämne: Wildlife");
        expect(screen.getByRole("heading", {name: "#101: Safety question 101?"}).closest("article"))
            .toHaveTextContent("Ämne: Safety");
        expect(subjectSelect()).toHaveDisplayValue("Alla ämnen (102 frågor)");
        expect(screen.getAllByText("Rätt svar:")).toHaveLength(20);
        expect(screen.getAllByText("Keep a safe distance.", {exact: false})).toHaveLength(20);
        expect(screen.getByRole("button", {name: "Föregående"})).toBeDisabled();
        await userEvent.click(screen.getByRole("button", {name: "Nästa"}));
        expect(await screen.findByRole("heading", {name: "#82: Safety question 82?"})).toBeInTheDocument();
        expect(screen.getByText("Sida 2 av 6")).toBeInTheDocument();
        expect(searches()).toEqual(["/api/admin/questions", "/api/admin/questions?page=1"]);
    });

    it("starts at the top of the list on a new page, but not after a search", async () => {
        const scrollIntoView = vi.fn();
        Element.prototype.scrollIntoView = scrollIntoView; // jsdom has no scrolling
        show();
        await userEvent.click(await screen.findByRole("button", {name: "Nästa"}));
        await screen.findByText("Sida 2 av 6");
        await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));

        await userEvent.type(screen.getByRole("searchbox"), "102");
        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("searchbox")).toHaveFocus();
    });

    it("searches in every subject from page one, once the typing has stopped", async () => {
        show();
        await userEvent.click(await screen.findByRole("button", {name: "Nästa"}));
        await screen.findByText("Sida 2 av 6");
        await userEvent.type(screen.getByRole("searchbox"), "102");

        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
        expect(screen.getByRole("heading", {name: "#102: Identify wildlife?"})).toBeInTheDocument();
        expect(searches().filter(endpoint => endpoint.includes("search="))).toEqual(["/api/admin/questions?search=102"]);

        await userEvent.clear(screen.getByRole("searchbox"));
        await userEvent.type(screen.getByRole("searchbox"), "no match");
        expect(await screen.findByText("Inga frågor matchar din sökning.")).toBeInTheDocument();
    });

    it("narrows the search to one subject and keeps the text", async () => {
        show();
        await userEvent.type(await screen.findByRole("searchbox"), "10");
        // 10, 100, 101 and 102 have "10" in their number.
        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(4));

        await userEvent.selectOptions(subjectSelect(), "2");
        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
        expect(screen.getByRole("heading", {name: "#102: Identify wildlife?"})).toBeInTheDocument();
        expect(screen.getByRole("searchbox")).toHaveValue("10");
        expect(screen.getByRole("button", {name: "Alla (1)"})).toBeInTheDocument();
    });

    it("shows that it is loading, and ignores a late answer for the previous subject", async () => {
        const bank = fakeQuestionBank(subjects, questions);
        let answerForSafety!: () => void;
        vi.mocked(apiClient).mockImplementation((async (endpoint: string) => {
            if (endpoint.endsWith("subjectId=1")) await new Promise<void>(resolve => { answerForSafety = resolve; });
            return bank(endpoint);
        }) as typeof apiClient);
        show();
        expect(screen.getByText("Laddar ämnen...")).toBeInTheDocument();
        await screen.findByRole("heading", {name: "#102: Identify wildlife?"});

        await userEvent.selectOptions(subjectSelect(), "1");
        await userEvent.selectOptions(subjectSelect(), "2");
        await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
        await act(async () => answerForSafety());
        expect(screen.getAllByRole("article")).toHaveLength(1);
        expect(screen.getByRole("heading", {name: "#102: Identify wildlife?"})).toBeInTheDocument();
    });

    it.each(["subjects", "questions"])("shows an error when %s fail to load", async resource => {
        const bank = fakeQuestionBank(subjects, questions);
        vi.mocked(apiClient).mockImplementation((async (endpoint: string) => {
            if (resource === "questions" && endpoint === "/api/subjects") return bank(endpoint);
            throw new Error("Server down");
        }) as typeof apiClient);
        show();
        expect(await screen.findByRole("alert")).toHaveTextContent(`Det gick inte att ladda ${resource === "subjects" ? "ämnena" : "frågorna"}. Försök igen.`);
    });

    it.each([
        ["subjects", [], "Inga ämnen tillgängliga."],
        ["questions", subjects, "Det finns inga frågor ännu."],
    ])("shows an empty state for no %s", async (_resource, existingSubjects, message) => {
        vi.mocked(apiClient).mockImplementation(fakeQuestionBank(existingSubjects, []));
        show();
        expect(await screen.findByText(message)).toBeInTheDocument();
    });
});
