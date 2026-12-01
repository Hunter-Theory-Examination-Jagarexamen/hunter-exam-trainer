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
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
            new Response(JSON.stringify([]), {
                status: 200,
                headers: {"Content-Type": "application/json"},
            }),
        ));

        render(
            <MemoryRouter>
                <Dashboard />
            </MemoryRouter>,
        );

        expect(await screen.findByText("Vad vill du öva på i dag?")).toBeInTheDocument();
        expect(screen.queryByText("Följ dina inlärningsframsteg.")).not.toBeInTheDocument();
    });
});
