import {afterEach, describe, expect, it, vi} from "vitest";
import {render, screen, within} from "@testing-library/react";
import SummaryCards from "../../../components/summary/SummaryCards";
import "../../../i18n/config";

afterEach(() => {
    vi.unstubAllGlobals();
});

const stubDashboard = () => {
    const body = {mockExams: 3, questionsAnswered: 120, averageScore: 72, bestScore: 90};
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
        new Response(JSON.stringify(body), {
            status: 200,
            headers: {"Content-Type": "application/json"},
        }),
    ));
};

describe("SummaryCards (Hem)", () => {
    it("groups the mock exam numbers in one card called Övningsprov (#264)", async () => {
        stubDashboard();
        render(<SummaryCards />);

        const heading = await screen.findByRole("heading", {name: "Övningsprov"});
        const card = heading.closest(".card") as HTMLElement;

        expect(within(card).getByText("Antal")).toBeInTheDocument();
        expect(within(card).getByText("3")).toBeInTheDocument();
        expect(within(card).getByText("Snitt")).toBeInTheDocument();
        expect(within(card).getByText("72%")).toBeInTheDocument();
        expect(within(card).getByText("Bäst")).toBeInTheDocument();
        expect(within(card).getByText("90%")).toBeInTheDocument();
    });

    it("keeps Besvarade frågor as its own card (#264)", async () => {
        stubDashboard();
        render(<SummaryCards />);

        const heading = await screen.findByRole("heading", {name: "Besvarade frågor"});
        const card = heading.closest(".card") as HTMLElement;

        expect(within(card).getByText("120")).toBeInTheDocument();
        expect(screen.queryByText("Genomsnittspoäng")).not.toBeInTheDocument();
        expect(screen.queryByText("Bästa poäng")).not.toBeInTheDocument();
    });

    it("shows Besvarade frågor as row: label left, number right", async () => {
        stubDashboard();
        render(<SummaryCards />);

        const heading = await screen.findByRole("heading", {name: "Besvarade frågor"});
        const card = heading.closest(".card") as HTMLElement;
        const row = within(card).getByText("Antal").closest(".card-row") as HTMLElement;

        expect(within(row).getByText("120")).toBeInTheDocument();
    });
});
