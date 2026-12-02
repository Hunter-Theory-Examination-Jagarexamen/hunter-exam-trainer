import {afterEach, describe, expect, it, vi} from "vitest";
import {render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import Dashboard from "../../../pages/Dashboard/Dashboard";
import "../../../i18n/config";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("Dashboard (Hem)", () => {
    it("asks what the learner wants to practise today (#264)", async () => {
        // A new response per request: Hem makes several, and a body can only be read once.
        vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(
            new Response(JSON.stringify([]), {
                status: 200,
                headers: {"Content-Type": "application/json"},
            }),
        )));

        render(
            <MemoryRouter>
                <Dashboard />
            </MemoryRouter>,
        );

        expect(await screen.findByText("Vad vill du öva på i dag?")).toBeInTheDocument();
        expect(screen.queryByText("Följ dina inlärningsframsteg.")).not.toBeInTheDocument();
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
                <Dashboard />
            </MemoryRouter>,
        );

        expect(await screen.findByText("Rekommenderat för dig")).toBeInTheDocument();
        expect(screen.queryByText("Snabbåtgärder")).not.toBeInTheDocument();
        expect(screen.queryByText("Senaste aktivitet")).not.toBeInTheDocument();
        expect(screen.queryByText("Besvarade frågor")).not.toBeInTheDocument();
    });
});
