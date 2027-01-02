// @vitest-environment jsdom
// Tests for src/pages/Admin/UserDetailPage.tsx (one user's progress).
// The texts are the real Swedish ones (setupTests.ts loads the translations).

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import UserDetailPage from "../../../pages/Admin/UserDetailPage";
import apiClient from "../../../api/apiClient.ts";
import type { UserProgress } from "../../../types/userProgress.ts";
import type { User } from "../../../types/user.ts";

vi.mock("../../../api/apiClient.ts", () => ({
    default: vi.fn(),
}));

const navigate = vi.fn();
vi.mock("react-router-dom", async () => {
    const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
    return { ...actual, useNavigate: () => navigate };
});

const baseUser: Omit<UserProgress, "mockExams" | "subjectPerformances" | "lastActivityAt"> = {
    userId: 1,
    fullName: "Test Participant",
    email: "test@participant.com",
    role: "PARTICIPANT",
    createdAt: "2026-01-01T00:00:00",
};

const emptyMockExams = {
    count: 0,
    latestScore: null,
    latestAt: null,
    bestScore: null,
    latestPassed: null,
};

function renderPage(currentUser?: User | null, setUser: (user: User) => void = vi.fn()) {
    return render(
        <MemoryRouter initialEntries={["/admin/users/1"]}>
            <Routes>
                <Route element={<CurrentUserOutlet user={currentUser ?? null} setUser={setUser} />}>
                    <Route path="/admin/users/:userId" element={<UserDetailPage />} />
                </Route>
            </Routes>
        </MemoryRouter>
    );
}

// Supplies the same outlet context Layout passes down (the signed-in user and a setter).
function CurrentUserOutlet({ user, setUser }: { user: User | null; setUser: (user: User) => void }) {
    return <Outlet context={{ user, isLoading: false, error: "", setUser }} />;
}

const participantProgress = () => ({
    ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
});

// Loading and deleting a user share one address; only the method differs.
const isDeletion = (url: string, options?: RequestInit) =>
    url === "/api/admin/users/1" && options?.method === "DELETE";

const adminUser: User = {
    id: 99, fullName: "Admin User", email: "admin@test.com", role: "ADMIN", createdAt: "2026-01-01T00:00:00",
};

describe("UserDetailPage", () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // ─── EXISTING TESTS ───

    it("shows a user with no results as empty (not as an error)", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: null,
            subjectPerformances: [],
            mockExams: emptyMockExams,
        });
        renderPage();
        expect(await screen.findByText("Test Participant")).toBeInTheDocument();
        expect(screen.getByText("Inga övningsprov ännu.")).toBeInTheDocument();
        expect(screen.getByText("Inga svar ännu.")).toBeInTheDocument();
        expect(screen.getByText("Aldrig")).toBeInTheDocument();
    });

    it("shows mock exam summary for a user with only exams", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: "2026-10-15T10:00:00",
            subjectPerformances: [],
            mockExams: { count: 2, latestScore: 89, latestAt: "2026-10-15T10:00:00", bestScore: 92, latestPassed: true },
        });
        renderPage();
        expect(await screen.findByText("Antal: 2")).toBeInTheDocument();
        expect(screen.getByText(/89%/)).toBeInTheDocument();
        expect(screen.getByText(/92%/)).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Godkänt" })).toBeInTheDocument();
        expect(screen.getByText("Inga svar ännu.")).toBeInTheDocument();
    });

    it("shows practice subjects for a user with only practice", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: "2026-10-16T10:00:00",
            subjectPerformances: [{ subjectId: 3, subjectName: "Ekologi", mastered: 16, total: 20, answered: 20, percentage: 80 }],
            mockExams: emptyMockExams,
        });
        const { container } = renderPage();
        expect(await screen.findByText("Ekologi")).toBeInTheDocument();
        expect(screen.getByText("80%")).toBeInTheDocument();
        expect(container.querySelector(".progress-fill")).toHaveStyle({ width: "80%" });
        expect(screen.getByText("Inga övningsprov ännu.")).toBeInTheDocument();
    });

    it("shows both sections for a user with practice and exams", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: "2026-10-15T10:00:00",
            subjectPerformances: [{ subjectId: 3, subjectName: "Ekologi", mastered: 14, total: 20, answered: 20, percentage: 70 }],
            mockExams: { count: 1, latestScore: 89, latestAt: "2026-10-15T10:00:00", bestScore: 89, latestPassed: true },
        });
        renderPage();
        expect(await screen.findByText("Antal: 1")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Godkänt" })).toBeInTheDocument();
        expect(screen.getByText("Ekologi")).toBeInTheDocument();
        expect(screen.queryByText("Inga övningsprov ännu.")).not.toBeInTheDocument();
        expect(screen.queryByText("Inga svar ännu.")).not.toBeInTheDocument();
    });

    it("shows 'Not passed' when the latest exam failed", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: "2026-10-15T10:00:00",
            subjectPerformances: [],
            mockExams: { count: 1, latestScore: 84, latestAt: "2026-10-15T10:00:00", bestScore: 84, latestPassed: false },
        });
        renderPage();
        expect(await screen.findByRole("img", { name: "Ej godkänt" })).toBeInTheDocument();
    });

    it("asks for the user from the address and shows their name and email", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
        });
        renderPage();
        expect(await screen.findByRole("heading", { name: "Test Participant" })).toBeInTheDocument();
        expect(screen.getByText("test@participant.com")).toBeInTheDocument();
        expect(apiClient).toHaveBeenCalledWith("/api/admin/users/1");
        expect(screen.getByRole("link", { name: "Alla användare" })).toHaveAttribute("href", "/admin/users");
    });

    it.each([
        ["PARTICIPANT", "Deltagare"],
        ["ADMIN", "Administratör"],
    ] as const)("shows the role %s as %s", async (role, text) => {
        vi.mocked(apiClient).mockResolvedValue({ ...participantProgress(), role });
        renderPage();
        expect(await screen.findByText(text)).toBeInTheDocument();
    });

    it("says when the user doesn't exist", async () => {
        vi.mocked(apiClient).mockImplementation(() =>
            Promise.reject(Object.assign(new Error("not found"), { status: 404 })));
        renderPage();
        expect(await screen.findByRole("alert")).toHaveTextContent("Användaren finns inte.");
    });

    // ─── Participant-controlled sharing ───

    it("says nothing is shared when the participant shares neither category", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: null,
            subjectPerformances: null,
            mockExams: null,
        });
        renderPage();

        expect(await screen.findByText("Deltagaren har inte delat några resultat.")).toBeInTheDocument();
        // Not "no results yet" and not "never" — that would misrepresent hidden data.
        expect(screen.queryByText("Inga övningsprov ännu.")).not.toBeInTheDocument();
        expect(screen.queryByText("Inga svar ännu.")).not.toBeInTheDocument();
        expect(screen.queryByText("Aldrig")).not.toBeInTheDocument();
    });

    it("shows only the shared category when sharing is partial", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            lastActivityAt: null,
            subjectPerformances: [{ subjectId: 3, subjectName: "Ekologi", mastered: 16, total: 20, answered: 20, percentage: 80 }],
            mockExams: null,
        });
        renderPage();

        expect(await screen.findByText("Ekologi")).toBeInTheDocument();
        expect(screen.getByText("Inte delad av deltagaren.")).toBeInTheDocument();
        expect(screen.queryByText("Inga övningsprov ännu.")).not.toBeInTheDocument();
        // Last activity only covers shared results, so it says so instead of "never".
        expect(screen.getByText("Ingen aktivitet i de delade resultaten.")).toBeInTheDocument();
        expect(screen.queryByText("Aldrig")).not.toBeInTheDocument();
    });

    it("says nothing about sharing or results on an administrator's page", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser, role: "ADMIN", lastActivityAt: null, subjectPerformances: null, mockExams: null,
        });
        renderPage();

        expect(await screen.findByRole("heading", { name: "Test Participant" })).toBeInTheDocument();
        expect(screen.queryByText(/dela[td]/i)).not.toBeInTheDocument();
        expect(screen.queryByText("Senaste aktivitet")).not.toBeInTheDocument();
    });

    // ─── Admin deletes a participant ───

    it("shows the delete button for a participant", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
        });
        renderPage();

        expect(await screen.findByText("Ta bort deltagarkonto")).toBeInTheDocument();
    });

    it("does not show the delete button for an admin", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser,
            role: "ADMIN",
            lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
        });
        renderPage();

        await screen.findByText("Test Participant");
        expect(screen.queryByText("Ta bort deltagarkonto")).not.toBeInTheDocument();
    });

    it("opens the confirmation dialog with the participant's name (genitive)", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
        });
        renderPage();

        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));

        // The genitive comes from getGenitive, not from the translation
        expect(screen.getByRole("dialog")).toHaveTextContent("Ta bort Test Participants konto?");

        expect(screen.getByLabelText("Bekräfta med ditt lösenord")).toHaveAttribute("type", "password");
        expect(screen.getByLabelText("Bekräfta med ditt lösenord")).toBeRequired();
    });

    it.each([
        ["Anna", "Ta bort Annas konto?", "Annas konto, alla deras svar"],
        ["Hans", "Ta bort Hans konto?", "Hans konto, alla deras svar"],
    ])("writes the genitive of %s once in the dialog", async (fullName, title, text) => {
        vi.mocked(apiClient).mockResolvedValue({ ...participantProgress(), fullName });
        renderPage();

        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));

        expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
        expect(screen.getByRole("dialog")).toHaveTextContent(text);
    });

    it("cancel closes the dialog without calling the API", async () => {
        vi.mocked(apiClient).mockResolvedValue({
            ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
        });
        renderPage();

        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));
        fireEvent.click(screen.getByText("Avbryt"));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(vi.mocked(apiClient).mock.calls.some(([url, options]) => isDeletion(url, options))).toBe(false);
    });

    it("confirm calls deleteParticipant and navigates to the list", async () => {
        // By address, not by call order: the page may load more than once.
        let resolveDelete: (value: unknown) => void;
        vi.mocked(apiClient).mockImplementation((url, options) =>
            isDeletion(url, options)
                ? new Promise(resolve => { resolveDelete = resolve; })
                : Promise.resolve(participantProgress())
        );

        renderPage();

        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));
        expect(screen.getByText("Ta bort konto")).toBeDisabled();
        expect(apiClient).not.toHaveBeenCalledWith("/api/admin/users/1", expect.anything());
        fireEvent.change(screen.getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "admin-password" } });

        fireEvent.click(screen.getByText("Ta bort konto"));
        expect(screen.getByRole("button", { name: "Tar bort…" })).toBeDisabled();

        resolveDelete!(undefined);

        await waitFor(() => {
            expect(apiClient).toHaveBeenCalledWith("/api/admin/users/1", {
                method: "DELETE", body: JSON.stringify({ password: "admin-password" }),
            });
        });
        expect(navigate).toHaveBeenCalledWith(
            "/admin/users",
            { replace: true, state: { deleted: "Test Participants" } }
        );
    });

    it("shows a Swedish error and does not navigate if the account is gone (404)", async () => {
        vi.mocked(apiClient).mockImplementation((url, options) => {
            if (isDeletion(url, options)) {
                return Promise.reject(Object.assign(
                    new Error(JSON.stringify({ message: "User not found" })), { status: 404 }));
            }
            return Promise.resolve({
                ...baseUser, lastActivityAt: null, subjectPerformances: [], mockExams: emptyMockExams,
            });
        });

        renderPage();

        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));
        fireEvent.change(screen.getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "admin-password" } });

        fireEvent.click(screen.getByText("Ta bort konto"));

        expect(await screen.findByText("Kontot finns inte längre. Ladda om listan med användare.")).toBeInTheDocument();
        expect(screen.queryByText("User not found")).not.toBeInTheDocument();
        expect(navigate).not.toHaveBeenCalled();
    });

    it("shows an incorrect-password error and allows a retry", async () => {
        let deletionAttempts = 0;
        vi.mocked(apiClient).mockImplementation((url, options) => {
            if (isDeletion(url, options)) {
                deletionAttempts++;
                return deletionAttempts === 1
                    ? Promise.reject(Object.assign(new Error(JSON.stringify({ code: "WRONG_PASSWORD", message: "Wrong password" })), { status: 400 }))
                    : Promise.resolve(null);
            }
            return Promise.resolve(participantProgress());
        });
        renderPage();
        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));
        const passwordField = screen.getByLabelText("Bekräfta med ditt lösenord");
        expect(passwordField).toHaveFocus();
        fireEvent.change(passwordField, { target: { value: "wrong" } });
        fireEvent.click(screen.getByText("Ta bort konto"));
        expect(await screen.findByRole("alert")).toHaveTextContent("Fel lösenord. Försök igen.");
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(passwordField).toHaveFocus();
        fireEvent.change(passwordField, { target: { value: "correct" } });
        fireEvent.click(screen.getByText("Ta bort konto"));
        await waitFor(() => expect(navigate).toHaveBeenCalledWith(
            "/admin/users", { replace: true, state: { deleted: "Test Participants" } }
        ));
        expect(deletionAttempts).toBe(2);
    });

    it("shows the general error, not wrong password, for a 400 without that code", async () => {
        vi.mocked(apiClient).mockImplementation((url, options) =>
            isDeletion(url, options)
                ? Promise.reject(Object.assign(new Error(JSON.stringify({ message: "Please provide a valid JSON request body" })), { status: 400 }))
                : Promise.resolve(participantProgress()));
        renderPage();
        fireEvent.click(await screen.findByText("Ta bort deltagarkonto"));
        fireEvent.change(screen.getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "admin-password" } });
        fireEvent.click(screen.getByText("Ta bort konto"));
        expect(await screen.findByRole("alert")).toHaveTextContent("Kunde inte ta bort kontot. Försök igen.");
        expect(screen.queryByText("Fel lösenord. Försök igen.")).not.toBeInTheDocument();
    });

    // ─── Promote / demote ───

    it("offers to make a participant an administrator", async () => {
        vi.mocked(apiClient).mockResolvedValue(participantProgress());
        renderPage(adminUser);

        expect(await screen.findByText("Gör till administratör")).toBeInTheDocument();
        expect(screen.queryByText("Gör till deltagare")).not.toBeInTheDocument();
    });

    it("offers to make an administrator a participant", async () => {
        vi.mocked(apiClient).mockResolvedValue({ ...participantProgress(), role: "ADMIN" });
        renderPage(adminUser);

        expect(await screen.findByText("Gör till deltagare")).toBeInTheDocument();
        expect(screen.queryByText("Gör till administratör")).not.toBeInTheDocument();
        // The delete button is only for participants.
        expect(screen.queryByText("Ta bort deltagarkonto")).not.toBeInTheDocument();
    });

    it("promotes after confirmation and updates the page", async () => {
        vi.mocked(apiClient).mockImplementation((url) =>
            url.includes("/role")
                ? Promise.resolve({ userId: 1, fullName: "Test Participant", role: "ADMIN" })
                : Promise.resolve(participantProgress()));
        renderPage(adminUser);

        fireEvent.click(await screen.findByText("Gör till administratör"));
        expect(screen.getByText("Gör Test Participant till administratör?")).toBeInTheDocument();

        fireEvent.click(within(screen.getByRole("dialog")).getByText("Gör till administratör"));

        await waitFor(() => {
            expect(apiClient).toHaveBeenCalledWith("/api/admin/users/1/role", {
                method: "PUT",
                body: JSON.stringify({ role: "ADMIN" }),
            });
        });
        expect(await screen.findByText("Test Participant är nu administratör.")).toBeInTheDocument();
        // The page now shows the admin view of this person: no results, no deletion.
        expect(screen.queryByText("Senaste aktivitet")).not.toBeInTheDocument();
        expect(screen.getByText("Gör till deltagare")).toBeInTheDocument();
        expect(screen.queryByText("Ta bort deltagarkonto")).not.toBeInTheDocument();
        expect(screen.queryByText("Gör Test Participant till administratör?")).not.toBeInTheDocument();
    });

    it("demotes after confirmation", async () => {
        vi.mocked(apiClient).mockImplementation((url) =>
            url.includes("/role")
                ? Promise.resolve({ userId: 1, fullName: "Test Participant", role: "PARTICIPANT" })
                : Promise.resolve({ ...participantProgress(), role: "ADMIN" }));
        renderPage(adminUser);

        fireEvent.click(await screen.findByText("Gör till deltagare"));
        expect(screen.getByText("Gör Test Participant till deltagare?")).toBeInTheDocument();

        fireEvent.click(within(screen.getByRole("dialog")).getByText("Gör till deltagare"));

        await waitFor(() => {
            expect(apiClient).toHaveBeenCalledWith("/api/admin/users/1/role", {
                method: "PUT",
                body: JSON.stringify({ role: "PARTICIPANT" }),
            });
        });
        expect(await screen.findByText("Test Participant är nu deltagare.")).toBeInTheDocument();
        expect(screen.getByText("Gör till administratör")).toBeInTheDocument();
    });

    it("cancelling the role dialog does not call the API", async () => {
        vi.mocked(apiClient).mockResolvedValue(participantProgress());
        renderPage(adminUser);

        fireEvent.click(await screen.findByText("Gör till administratör"));
        fireEvent.click(screen.getByText("Avbryt"));

        expect(screen.queryByText("Gör Test Participant till administratör?")).not.toBeInTheDocument();
        expect(apiClient).toHaveBeenCalledTimes(1); // only the initial load
    });

    it("shows a Swedish text when the last administrator would be demoted", async () => {
        vi.mocked(apiClient).mockImplementation((url) =>
            url.includes("/role")
                ? Promise.reject(Object.assign(new Error(JSON.stringify({
                    code: "LAST_ADMIN",
                    message: "The last administrator cannot be demoted.",
                })), { status: 409 }))
                : Promise.resolve({ ...participantProgress(), role: "ADMIN" }));
        renderPage(adminUser);

        fireEvent.click(await screen.findByText("Gör till deltagare"));
        fireEvent.click(within(screen.getByRole("dialog")).getByText("Gör till deltagare"));

        expect(await screen.findByText(
            "Det måste finnas minst en administratör kvar, så rollen kan inte ändras.")).toBeInTheDocument();
        // Still an admin on the page: no "make administrator" button. (The page's
        // "Gör till deltagare" has the same text as the dialog's, which stays open.)
        expect(screen.queryByText("Gör till administratör")).not.toBeInTheDocument();
    });

    it("moves focus into the role dialog and back to its button when it closes", async () => {
        vi.mocked(apiClient).mockResolvedValue(participantProgress());
        renderPage(adminUser);

        const openButton = await screen.findByText("Gör till administratör");
        await userEvent.click(openButton);
        expect(within(screen.getByRole("dialog")).getByText("Avbryt")).toHaveFocus();

        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(openButton).toHaveFocus();
    });

    it("focuses the password field when stepping down", async () => {
        vi.mocked(apiClient).mockResolvedValue({ ...participantProgress(), role: "ADMIN", userId: 99 });
        renderPage(adminUser);

        fireEvent.click(await screen.findByText("Lämna administratörsrollen"));
        expect(screen.getByLabelText("Bekräfta med ditt lösenord")).toHaveFocus();
    });

    it("lets the signed-in administrator step down with their password", async () => {
        vi.mocked(apiClient).mockImplementation((url) =>
            url.includes("/role")
                ? Promise.resolve({ userId: 99, fullName: "Admin User", role: "PARTICIPANT" })
                : Promise.resolve({ ...participantProgress(), role: "ADMIN", userId: 99 }));
        const setUser = vi.fn();
        renderPage(adminUser, setUser);

        fireEvent.click(await screen.findByText("Lämna administratörsrollen"));
        const dialog = screen.getByRole("dialog");
        expect(within(dialog).getByText("Lämna din administratörsroll?")).toBeInTheDocument();
        const confirm = within(dialog).getByRole("button", { name: "Lämna administratörsrollen" });
        expect(confirm).toBeDisabled(); // no password yet

        fireEvent.change(within(dialog).getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "secret" } });
        fireEvent.click(confirm);

        await waitFor(() => {
            expect(apiClient).toHaveBeenCalledWith("/api/admin/users/99/role", {
                method: "PUT",
                body: JSON.stringify({ role: "PARTICIPANT", password: "secret" }),
            });
        });
        // The signed-in user is now a participant, so AdminRoute leaves the admin views.
        await waitFor(() => expect(setUser).toHaveBeenCalledWith({ ...adminUser, role: "PARTICIPANT" }));
    });

    it("keeps the administrator when stepping down with a wrong password", async () => {
        vi.mocked(apiClient).mockImplementation((url) =>
            url.includes("/role")
                ? Promise.reject(Object.assign(new Error(JSON.stringify({ code: "WRONG_PASSWORD", message: "Wrong password" })), { status: 400 }))
                : Promise.resolve({ ...participantProgress(), role: "ADMIN", userId: 99 }));
        const setUser = vi.fn();
        renderPage(adminUser, setUser);

        fireEvent.click(await screen.findByText("Lämna administratörsrollen"));
        const dialog = screen.getByRole("dialog");
        fireEvent.change(within(dialog).getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "wrong" } });
        fireEvent.click(within(dialog).getByRole("button", { name: "Lämna administratörsrollen" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Fel lösenord. Försök igen.");
        expect(setUser).not.toHaveBeenCalled();
    });
});
