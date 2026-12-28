import {afterEach, describe, expect, it, vi} from "vitest";
import {render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import HomePage from "../../../pages/Home/HomePage";
import "../../../i18n/config";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("HomePage (Hem)", () => {
    it("shows the page name as heading until the user has loaded", async () => {
        // A new response per request: Hem makes several, and a body can only be read once.
        vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(
            new Response(JSON.stringify([]), {
                status: 200,
                headers: {"Content-Type": "application/json"},
            }),
        )));

        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>,
        );

        expect(await screen.findByRole("heading", {level: 1, name: "Hem"})).toBeInTheDocument();
        expect(screen.queryByText("Vad vill du öva på i dag?")).not.toBeInTheDocument();
    });

    it("looks forward only: no quick actions, summary cards or recent activity", async () => {
        vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(
            new Response(JSON.stringify([]), {
                status: 200,
                headers: {"Content-Type": "application/json"},
            }),
        )));

        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>,
        );

        expect(await screen.findByText("Rekommenderat för dig")).toBeInTheDocument();
        expect(screen.queryByText("Snabbåtgärder")).not.toBeInTheDocument();
        expect(screen.queryByText("Senaste aktivitet")).not.toBeInTheDocument();
        expect(screen.queryByText("Besvarade frågor")).not.toBeInTheDocument();
    });
});
