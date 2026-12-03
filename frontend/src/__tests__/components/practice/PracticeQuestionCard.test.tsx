// Tests for src/components/practice/PracticeQuestionCard.tsx
//
// PracticeQuestionCard is a "controlled" component: the parent page decides which
// answer is selected and whether feedback is shown, and passes that in as props.
// So each test draws it with the props it wants and checks what the user sees.

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PracticeQuestionCard from "../../../components/practice/PracticeQuestionCard";
import type { PracticeQuestion } from "../../../types/practiceQuestions";

vi.mock("../../../api/apiClient.ts", () => ({
    default: vi.fn(),
}));

// A small made-up question. Option ids are letters, as on the practice page.
// Which option is correct comes from the server's reply (see the feedback objects below).
const question: PracticeQuestion = {
    id: "q1",
    subjectArea: "Test subject",
    question: "Which animal is a deer?",
    options: [
        { id: "A", answer: "Wild boar" },
        { id: "B", answer: "Roe deer" },
        { id: "C", answer: "Fox" },
    ],
};

// Server replies: B is the correct option. The options above don't say which one
// is correct, so the card can only know it from the server's reply.
const rightAnswer = { correct: true, correctOption: "B", explanation: null } as const;
const wrongAnswer = { correct: false, correctOption: "B", explanation: null } as const;

// Draw the component. Defaults: nothing selected, no feedback, mock callbacks.
// A test overrides only the props it cares about.
function renderQuestion(props: Partial<React.ComponentProps<typeof PracticeQuestionCard>> = {}) {
    render(
        <PracticeQuestionCard
            question={question}
            selectedAnswer={null}
            feedback={null}
            onAnswerSelect={vi.fn()}
            {...props}
        />
    );
}

describe("PracticeQuestionCard", () => {

    it("shows the question and all answer choices", () => {
        renderQuestion();

        expect(screen.getByText("Which animal is a deer?")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Wild boar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Roe deer" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fox" })).toBeInTheDocument();
    });

    it("calls onAnswerSelect with the id of the clicked choice", async () => {
        const onAnswerSelect = vi.fn();
        renderQuestion({ onAnswerSelect });

        await userEvent.click(screen.getByRole("button", { name: "Roe deer" }));

        expect(onAnswerSelect).toHaveBeenCalledWith("B");
    });

    it("locks all choices once one is picked, before the check comes back", () => {
        renderQuestion({ selectedAnswer: "B", isChecking: true });

        // aria-pressed is what a screen reader announces as "pressed".
        expect(screen.getByRole("button", { name: "Roe deer" })).toHaveAttribute("aria-pressed", "true");
        for (const name of ["Wild boar", "Roe deer", "Fox"]) {
            expect(screen.getByRole("button", { name })).toBeDisabled();
        }
    });

    it("shows Rätt! (correct) when the selected answer is right", () => {
        renderQuestion({ selectedAnswer: "B", feedback: rightAnswer });

        expect(screen.getByText("Rätt!")).toBeInTheDocument();
    });

    it("shows Fel (incorrect) and the right answer when the selected answer is wrong", () => {
        renderQuestion({ selectedAnswer: "A", feedback: wrongAnswer });

        // /Fel/ is a regular expression: it finds the text that *contains* "Fel".
        // toHaveTextContent then checks the whole sentence the user reads, including
        // the bold part, without depending on which HTML tag makes it bold.
        expect(screen.getByText(/Fel/)).toHaveTextContent("Rätt svar är: Roe deer");
        expect(screen.queryByText("Rätt!")).not.toBeInTheDocument();
    });

    it("moves focus to the feedback so screen readers read it", () => {
        renderQuestion({ selectedAnswer: "B", feedback: rightAnswer });

        // document.activeElement is the element that has focus right now.
        // Screen readers read the focused element, so the feedback must have it.
        // If someone removes the focus code, sighted users see no difference,
        // so this test guards it.
        expect(document.activeElement).toHaveTextContent("Rätt!");
    });

    it("opens a question report with the question's id preset", async () => {
        const apiClient = (await import("../../../api/apiClient")).default;
        vi.mocked(apiClient).mockResolvedValue("");
        renderQuestion({ question: { ...question, id: "12" } });

        await userEvent.click(screen.getByRole("button", { name: "Rapportera fel i frågan" }));
        expect(screen.getByRole("dialog", { name: "Ge feedback" })).toBeInTheDocument();
        expect(screen.getByLabelText("Vad gäller det?")).toHaveValue("QUESTION");

        await userEvent.type(screen.getByLabelText("Ditt meddelande"), "Bilden saknas");
        await userEvent.click(screen.getByRole("button", { name: "Skicka" }));

        expect(JSON.parse(vi.mocked(apiClient).mock.lastCall![1]!.body as string))
            .toEqual({ type: "QUESTION", text: "Bilden saknas", questionId: 12 });
    });
});
