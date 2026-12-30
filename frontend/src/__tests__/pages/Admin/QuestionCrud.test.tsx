import {MemoryRouter} from "react-router-dom";
import {beforeEach, describe, expect, it, vi} from "vitest";
import {act, fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuestionBankPage from "../../../pages/Admin/QuestionBankPage";
import apiClient from "../../../api/apiClient";
import type {Question} from "../../../types/question";
import {fakeQuestionBank} from "../../fakeQuestionBank";

vi.mock("../../../api/apiClient", () => ({default: vi.fn()}));
const subjects = [{id: 1, name: "Safety", description: "Safety"},
    {id: 2, name: "Wildlife", description: "Wildlife"}];
const question: Question = {id: 1, questionText: "Original question?", optionA: "Moose", optionB: "Deer",
    optionC: "Fox", optionD: "Bear", correctAnswer: "C", explanation: "An explanation",
    imageUrl: "https://example.com/existing.jpg", subject: subjects[0]};

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiClient).mockImplementation(fakeQuestionBank(subjects, [question]));
});

async function open(mode: "create" | "edit" | "delete") {
    render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
    await screen.findByRole("heading", {name: "#1: Original question?"}, {timeout: 5000});
    await userEvent.click(screen.getByRole("button", {name: mode === "create" ? "Lägg till fråga" : `${mode === "edit" ? "Redigera" : "Ta bort"} fråga 1`}));
}

async function fillCreate() {
    await userEvent.selectOptions(screen.getByLabelText("Frågans ämne (obligatoriskt)"), "1");
    await userEvent.type(screen.getByLabelText("Frågetext (obligatoriskt)"), "New question?");
    for (const [letter, value] of [["A", "Moose"], ["B", "Deer"], ["C", "Fox"], ["D", "Bear"]]) {
        await userEvent.type(screen.getByLabelText(`Alternativ ${letter} (obligatoriskt)`), value);
    }
    await userEvent.click(screen.getByRole("radio", {name: "Rätt alternativ C"}));
}

const mutations = () => vi.mocked(apiClient).mock.calls.filter(([, options]) => options?.method);

describe("Admin question CRUD", () => {
    it("displays the bank image and handles loading failure", async () => {
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        const image = await screen.findByRole("img", {name: "Bild för fråga: Original question?"});
        expect(image).toHaveAttribute("src", question.imageUrl);
        fireEvent.error(image);
        expect(screen.queryByRole("img")).not.toBeInTheDocument();
        expect(screen.getByText("Frågebilden är inte tillgänglig.")).toBeInTheDocument();
        expect(screen.getByRole("heading", {name: "#1: Original question?"})).toBeInTheDocument();
    });

    it("creates with an image URL and previews it", async () => {
        await open("create");
        await fillCreate();
        const imageUrl = "https://example.com/new.jpg";
        fireEvent.change(screen.getByLabelText("Bild-URL (valfritt)"), {target: {value: ` ${imageUrl} `}});
        expect(within(screen.getByRole("form")).getByRole("img")).toHaveAttribute("src", imageUrl);
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(JSON.parse(mutations()[0][1]!.body as string)).toEqual({
            questionText: "New question?", optionA: "Moose", optionB: "Deer", optionC: "Fox", optionD: "Bear",
            correctAnswer: "C", explanation: "", subjectId: 1, imageUrl});
    });

    it.each(["replace", "remove", "clear"])("can %s an existing image", async mode => {
        await open("edit");
        const input = screen.getByLabelText("Bild-URL (valfritt)");
        expect(input).toHaveValue(question.imageUrl);
        expect(input).toHaveAttribute("maxlength", "1000");
        if (mode === "remove") await userEvent.click(screen.getByRole("button", {name: "Ta bort bild"}));
        else fireEvent.change(input, {target: {value: mode === "replace" ? "https://example.com/replaced.jpg" : ""}});
        const imageUrl = mode === "replace" ? "https://example.com/replaced.jpg" : null;
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(JSON.parse(mutations()[0][1]!.body as string)).toEqual({
            questionText: question.questionText, optionA: "Moose", optionB: "Deer", optionC: "Fox", optionD: "Bear",
            correctAnswer: "C", explanation: question.explanation, subjectId: 1, imageUrl});
        await screen.findByText("Fråga #1 uppdaterades i Safety.");
        await waitFor(() => {
            if (imageUrl) expect(screen.getByRole("img")).toHaveAttribute("src", imageUrl);
            else expect(screen.queryByRole("img")).not.toBeInTheDocument();
        });
    });

    it.each(["javascript:alert(1)", "not a URL", "https://example.com/" + "a".repeat(1000)])(
        "rejects invalid image input without sending (%#)", async value => {
            await open("edit");
            fireEvent.change(screen.getByLabelText("Bild-URL (valfritt)"), {target: {value}});
            await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
            expect(screen.getByRole("alert")).toHaveTextContent(value.length > 1000
                ? "Bild-URL får högst vara 1000 tecken." : "Ange en fullständig HTTP- eller HTTPS-bild-URL.");
            expect(mutations()).toHaveLength(0);
        });

    it("can add a question to an empty subject and cancel without sending", async () => {
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        await screen.findByRole("heading", {name: "#1: Original question?"}, {timeout: 5000});
        await userEvent.selectOptions(screen.getByLabelText("Ämne"), "2");
        await screen.findByText("Inga frågor tillgängliga för detta ämne.");
        await userEvent.click(screen.getByRole("button", {name: "Lägg till fråga"}));
        expect(screen.getByLabelText("Frågans ämne (obligatoriskt)")).toHaveValue("2");
        await userEvent.click(screen.getByRole("button", {name: "Avbryt"}));
        expect(screen.queryByRole("form")).not.toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Lägg till fråga"})).toHaveFocus();
        expect(mutations()).toHaveLength(0);
    });

    it("preserves a matching search after an edit", async () => {
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        await userEvent.type(await screen.findByRole("searchbox"), "Original");
        await userEvent.click(await screen.findByRole("button", {name: "Redigera fråga 1"}));
        fireEvent.change(screen.getByLabelText("Förklaring (valfritt)"), {target: {value: "Updated explanation"}});
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(await screen.findByText("Fråga #1 uppdaterades i Safety.")).toBeInTheDocument();
        expect(screen.getByRole("searchbox")).toHaveValue("Original");
        expect(await screen.findByText(/Updated explanation/)).toBeInTheDocument();
    });

    it("validates required text, all four options, and a correct selection before sending", async () => {
        await open("create");
        await userEvent.type(screen.getByLabelText("Frågetext (obligatoriskt)"), "   ");
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(screen.getByRole("alert")).toHaveTextContent("Ange frågetext.");
        await userEvent.clear(screen.getByLabelText("Frågetext (obligatoriskt)"));
        await userEvent.type(screen.getByLabelText("Frågetext (obligatoriskt)"), "Question?");
        for (const letter of ["A", "B", "C", "D"]) {
            await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
            expect(screen.getByRole("alert")).toHaveTextContent(`Ange text för alternativ ${letter}.`);
            await userEvent.type(screen.getByLabelText(`Alternativ ${letter} (obligatoriskt)`), "Answer");
        }
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(screen.getByRole("alert")).toHaveTextContent("Välj det rätta svarsalternativet.");
        expect(mutations()).toHaveLength(0);
    });

    it("creates with the latest selected option text and immediately shows the server question", async () => {
        await open("create");
        await fillCreate();
        await userEvent.clear(screen.getByLabelText("Alternativ C (obligatoriskt)"));
        await userEvent.type(screen.getByLabelText("Alternativ C (obligatoriskt)"), "Red fox");
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(apiClient).toHaveBeenCalledWith("/api/admin/questions", {method: "POST", body: JSON.stringify({
            questionText: "New question?", optionA: "Moose", optionB: "Deer", optionC: "Red fox", optionD: "Bear",
            correctAnswer: "C", explanation: "", subjectId: 1, imageUrl: null})});
        expect(await screen.findByRole("heading", {name: "#2: New question?"})).toBeInTheDocument();
        expect(screen.getByText("Fråga #2 skapades i Safety.")).toBeInTheDocument();
        expect(await screen.findByRole("option", {name: "Safety (2 frågor)"})).toBeInTheDocument();
    });

    it("prepopulates editing, maps correct text, preserves existing image data and immediately updates", async () => {
        await open("edit");
        expect(screen.getByRole("heading", {name: "Redigera fråga #1: Original question?"})).toBeInTheDocument();
        expect(screen.getByLabelText("Frågetext (obligatoriskt)")).toHaveValue(question.questionText);
        for (const letter of ["A", "B", "C", "D"] as const) {
            expect(screen.getByLabelText(`Alternativ ${letter} (obligatoriskt)`)).toHaveValue(question[`option${letter}`]);
        }
        expect(screen.getByLabelText("Förklaring (valfritt)")).toHaveValue(question.explanation);
        expect(screen.getByLabelText("Frågans ämne (obligatoriskt)")).toHaveValue("1");
        expect(screen.getByRole("radio", {name: "Rätt alternativ C"})).toBeChecked();
        await userEvent.clear(screen.getByLabelText("Alternativ C (obligatoriskt)"));
        await userEvent.type(screen.getByLabelText("Alternativ C (obligatoriskt)"), "Arctic fox");
        await userEvent.clear(screen.getByLabelText("Frågetext (obligatoriskt)"));
        await userEvent.type(screen.getByLabelText("Frågetext (obligatoriskt)"), "Updated question?");
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(apiClient).toHaveBeenCalledWith("/api/admin/questions/1", {method: "PUT", body: JSON.stringify({
            questionText: "Updated question?", optionA: "Moose", optionB: "Deer", optionC: "Arctic fox", optionD: "Bear",
            correctAnswer: "C", explanation: question.explanation, subjectId: 1, imageUrl: question.imageUrl})});
        const card = (await screen.findByRole("heading", {name: "#1: Updated question?"})).closest("article")!;
        expect(within(card).getByText(/Rätt svar:/).parentElement).toHaveTextContent("C");
        expect(screen.queryByRole("heading", {name: "#1: Original question?"})).not.toBeInTheDocument();
    });

    it("moves a question to another subject and updates both subjects' counts", async () => {
        await open("edit");
        await userEvent.selectOptions(screen.getByLabelText("Frågans ämne (obligatoriskt)"), "2");
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(await screen.findByText("Fråga #1 flyttades till Wildlife.")).toBeInTheDocument();
        expect(await screen.findByRole("option", {name: "Wildlife (1 frågor)"})).toBeInTheDocument();
        expect(screen.getByRole("option", {name: "Safety (0 frågor)"})).toBeInTheDocument();
        expect(screen.getByRole("heading", {name: "#1: Original question?"})).toBeInTheDocument();
        expect(JSON.parse(mutations()[0][1]!.body as string).subjectId).toBe(2);
    });

    it("asks for a subject when a question is added while all subjects are shown", async () => {
        await open("create");
        expect(screen.getByLabelText("Frågans ämne (obligatoriskt)")).toHaveDisplayValue("Välj ämne");
        for (const label of ["Frågetext", "Alternativ A", "Alternativ B", "Alternativ C", "Alternativ D"]) {
            fireEvent.change(screen.getByLabelText(`${label} (obligatoriskt)`), {target: {value: "Text"}});
        }
        await userEvent.click(screen.getByRole("radio", {name: "Rätt alternativ C"}));
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(screen.getByRole("alert")).toHaveTextContent("Välj ett tillgängligt ämne.");
        expect(mutations()).toHaveLength(0);
    });

    it("requires confirmation, cancels without a request, and deletes immediately on confirmation", async () => {
        await open("delete");
        expect(screen.getByRole("heading", {name: "Ta bort fråga #1?"})).toBeInTheDocument();
        expect(screen.getByText("Original question?")).toBeInTheDocument();
        expect(mutations()).toHaveLength(0);
        await userEvent.click(screen.getByRole("button", {name: "Avbryt"}));
        expect(screen.queryByRole("button", {name: "Ta bort fråga"})).not.toBeInTheDocument();
        expect(mutations()).toHaveLength(0);
        await userEvent.click(screen.getByRole("button", {name: "Ta bort fråga 1"}));
        await userEvent.click(screen.getByRole("button", {name: "Ta bort fråga"}));
        expect(apiClient).toHaveBeenCalledWith("/api/admin/questions/1", {method: "DELETE"});
        expect(await screen.findByText("Fråga #1 har tagits bort.")).toBeInTheDocument();
        expect(await screen.findByText("Det finns inga frågor ännu.")).toBeInTheDocument();
        expect(screen.queryByRole("article")).not.toBeInTheDocument();
    });

    it("asks in a pop-up, which Escape closes, back at the same question", async () => {
        await open("delete");
        expect(screen.getByRole("dialog", {name: "Ta bort fråga #1?"})).toBeInTheDocument();
        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Ta bort fråga 1"})).toHaveFocus();
        expect(mutations()).toHaveLength(0);
    });

    it("archives and restores a question, and shows how many are archived", async () => {
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        await screen.findByRole("button", {name: "Arkivera fråga 1"});
        await userEvent.click(screen.getByRole("button", {name: "Arkivera fråga 1"}));
        expect(await screen.findByText("Fråga #1 har arkiverats.")).toBeInTheDocument();
        expect(await screen.findByText("Arkiverad.")).toBeInTheDocument();
        expect(screen.getByRole("option", {name: "Safety (1 frågor)"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "Arkiverade (1)"})).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", {name: "Återställ fråga 1"}));
        expect(await screen.findByText("Fråga #1 har återställts.")).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText("Arkiverad.")).not.toBeInTheDocument());
        expect(screen.getByRole("option", {name: "Safety (1 frågor)"})).toBeInTheDocument();
        expect(mutations().map(([url, options]) => [url, options!.method, options!.body])).toEqual([
            ["/api/admin/questions/1/archived", "PATCH", '{"archived":true}'],
            ["/api/admin/questions/1/archived", "PATCH", '{"archived":false}'],
        ]);
    });

    it("filters on active and archived questions, and keeps the filter in the next subject", async () => {
        const archived = {...question, id: 2, questionText: "Old question?", archived: true};
        vi.mocked(apiClient).mockImplementation(fakeQuestionBank(subjects, [archived, question]));
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        await screen.findByRole("heading", {name: "#2: Old question?"});
        expect(screen.getAllByRole("article")).toHaveLength(2);

        await userEvent.click(screen.getByRole("button", {name: "Aktiva (1)"}));
        await waitFor(() => expect(screen.queryByRole("heading", {name: "#2: Old question?"})).not.toBeInTheDocument());
        expect(screen.getByRole("heading", {name: "#1: Original question?"})).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", {name: "Arkiverade (1)"}));
        expect(await screen.findByRole("heading", {name: "#2: Old question?"})).toBeInTheDocument();
        expect(screen.queryByRole("heading", {name: "#1: Original question?"})).not.toBeInTheDocument();
        await userEvent.type(screen.getByRole("searchbox"), "Original");
        expect(await screen.findByRole("button", {name: "Alla (1)"})).toBeInTheDocument();
        expect(screen.getByText("Inga frågor matchar din sökning.")).toBeInTheDocument();

        await userEvent.clear(screen.getByRole("searchbox"));
        await userEvent.selectOptions(screen.getByLabelText("Ämne"), "2");
        await screen.findByText("Inga frågor tillgängliga för detta ämne.");
        expect(screen.getByRole("button", {name: "Arkiverade (0)"})).toHaveAttribute("aria-pressed", "true");
    });

    it("warns while a mock exam has too few questions, and stops when one is restored", async () => {
        const bank = fakeQuestionBank(subjects, [question]);
        let archived = false;
        vi.mocked(apiClient).mockImplementation((async (endpoint: string, options?: RequestInit) => {
            if (endpoint === "/api/admin/questions/mock-exam-supply") return {available: archived ? 69 : 70, required: 70};
            if (options?.method === "PATCH") archived = JSON.parse(options.body as string).archived;
            return bank(endpoint, options);
        }) as typeof apiClient);
        render(<MemoryRouter><QuestionBankPage /></MemoryRouter>);
        await userEvent.click(await screen.findByRole("button", {name: "Arkivera fråga 1"}));
        expect(await screen.findByRole("alert")).toHaveTextContent("det finns 69 frågor att välja bland, men provet behöver 70");

        await userEvent.click(await screen.findByRole("button", {name: "Återställ fråga 1"}));
        await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    });

    it("points to archiving when a used question can't be deleted", async () => {
        await open("delete");
        vi.mocked(apiClient).mockRejectedValueOnce(Object.assign(new Error("{}"), {status: 409}));
        await userEvent.click(screen.getByRole("button", {name: "Ta bort fråga"}));
        expect(await screen.findByRole("alert")).toHaveTextContent("Arkivera den i stället.");
        expect(screen.getByRole("heading", {name: "#1: Original question?"})).toBeInTheDocument();
    });

    it.each(["create", "edit", "delete"] as const)("prevents duplicate %s requests and restores retry after failure", async mode => {
        await open(mode);
        if (mode === "create") await fillCreate();
        let reject!: (error: Error) => void;
        vi.mocked(apiClient).mockImplementationOnce(() => new Promise((_resolve, rejectRequest) => { reject = rejectRequest; }));
        const button = screen.getByRole("button", {name: mode === "delete" ? "Ta bort fråga" : "Spara fråga"});
        fireEvent.click(button);
        fireEvent.click(button);
        if (mode !== "delete") fireEvent.submit(screen.getByRole("form"));
        expect(mutations()).toHaveLength(1);
        expect(button).toBeDisabled();
        // The page can't be used meanwhile: the pop-up covers it, the form disables its controls.
        if (mode === "delete") {
            await userEvent.keyboard("{Escape}");
            expect(screen.getByRole("dialog")).toBeInTheDocument();
        } else {
            expect(screen.getByLabelText("Ämne")).toBeDisabled();
        }
        await act(async () => reject(new Error('{"message":"Database technical details"}')));
        expect(screen.getByRole("alert")).toHaveTextContent("Något gick fel. Försök igen.");
        expect(screen.getByRole("alert")).not.toHaveTextContent("Database technical details");
        expect(button).toBeEnabled();
        expect(screen.getByRole("heading", {name: "#1: Original question?"})).toBeInTheDocument();
        await userEvent.click(button);
        expect(mutations()).toHaveLength(2);
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it.each([
        ["404", 404, '{"message":"Question not found"}', "Frågan eller dess ämne finns inte längre."],
        ["403", 403, "API request failed: 403", "Du har inte behörighet att hantera frågor."],
        ["400", 400, '{"message":"Correct answer must match one of the option texts"}', "Servern godkände inte uppgifterna. Kontrollera fälten och försök igen."],
        ["500 with reference", 500, '{"message":"An unexpected error occurred and has been logged as code 7F3A2C. Please try again.","reference":"7F3A2C"}', "Ett oväntat fel uppstod (felkod 7F3A2C)."],
    ])("handles backend error %s", async (_label, status, body, message) => {
        await open("edit");
        // What apiClient throws for an HTTP error: the response body as message, plus the status.
        vi.mocked(apiClient).mockRejectedValueOnce(Object.assign(new Error(body), {status}));
        await userEvent.click(screen.getByRole("button", {name: "Spara fråga"}));
        expect(await screen.findByRole("alert")).toHaveTextContent(message);
        expect(screen.getByLabelText("Frågetext (obligatoriskt)")).toHaveValue(question.questionText);
    });
});
