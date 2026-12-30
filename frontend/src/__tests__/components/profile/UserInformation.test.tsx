// @vitest-environment jsdom
// Tests for src/components/profile/UserInformation.tsx (name, email and role on Profil).
// The texts are the real Swedish ones (setupTests.ts loads the translations).

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import UserInformation from "../../../components/profile/UserInformation";
import apiClient from "../../../api/apiClient.ts";

vi.mock("../../../api/apiClient.ts", () => ({
    default: vi.fn(),
}));

describe("UserInformation", () => {
    it.each([
        ["PARTICIPANT", "Deltagare"],
        ["ADMIN", "Administratör"],
    ])("shows the role %s as %s", async (role, text) => {
        vi.mocked(apiClient).mockResolvedValue({
            id: 1, fullName: "Test User", email: "test@example.com", role, createdAt: "2026-01-01T00:00:00",
        });
        render(<UserInformation />);

        expect(await screen.findByText(text)).toBeInTheDocument();
        expect(screen.queryByText(role)).not.toBeInTheDocument();
    });
});
