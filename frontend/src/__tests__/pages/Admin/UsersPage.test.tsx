// Tests for src/pages/Admin/UsersPage.tsx (/admin/users: the list of names).

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import apiClient from "../../../api/apiClient";
import UsersPage from "../../../pages/Admin/UsersPage";

vi.mock("../../../api/apiClient", () => ({ default: vi.fn() }));

// As the backend sends it: admins first, then participants, each by name.
const people = [
    { userId: 5, fullName: "Zara Admin", role: "ADMIN" },
    { userId: 2, fullName: "Anna Andersson", role: "PARTICIPANT" },
    { userId: 7, fullName: "Bertil Berg", role: "PARTICIPANT" },
];

const renderPage = () => render(<MemoryRouter><UsersPage /></MemoryRouter>);

beforeEach(() => vi.resetAllMocks());

describe("UsersPage (list)", () => {
    it("shows admins and participants in labelled groups, each name linking to its detail page", async () => {
        vi.mocked(apiClient).mockResolvedValue(people);
        renderPage();

        const admins = await screen.findByRole("region", { name: "Administratörer (1)" });
        const participants = screen.getByRole("region", { name: "Deltagare (2)" });
        expect(within(admins).getByRole("link", { name: "Zara Admin" })).toHaveAttribute("href", "/admin/users/5");
        expect(within(participants).getAllByRole("link").map(link => link.textContent))
            .toEqual(["Anna Andersson", "Bertil Berg"]);
        expect(within(participants).getByRole("link", { name: "Bertil Berg" })).toHaveAttribute("href", "/admin/users/7");
        expect(apiClient).toHaveBeenCalledWith("/api/admin/users");
    });

    it("says when there are no participants yet", async () => {
        vi.mocked(apiClient).mockResolvedValue([people[0]]);
        renderPage();

        expect(await screen.findByText("Inga deltagare ännu.")).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: /Deltagare/ })).not.toBeInTheDocument();
    });

    it("shows an error when the list can't be loaded", async () => {
        vi.mocked(apiClient).mockImplementation(() => Promise.reject(Object.assign(new Error("boom"), { status: 500 })));
        renderPage();

        expect(await screen.findByRole("alert")).toHaveTextContent("Kunde inte ladda deltagarnas framsteg. Försök igen.");
    });
});
