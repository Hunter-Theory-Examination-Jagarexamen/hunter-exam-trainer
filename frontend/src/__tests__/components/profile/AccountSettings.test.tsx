// @vitest-environment jsdom
// Tests for src/components/profile/AccountSettings.tsx

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AccountSettings from "../../../components/profile/AccountSettings";
import apiClient from "../../../api/apiClient";

vi.mock("../../../api/apiClient", () => ({ default: vi.fn() }));

vi.mock("react-i18next", () => {
    const t = (key: string) => key;
    return { useTranslation: () => ({ t }) };
});

const apiClientMock = vi.mocked(apiClient);

// Opens the form and submits it with a valid new password.
const submitPasswordChange = () => {
    fireEvent.click(screen.getByRole("button", { name: "profile.changePasswordButton" }));
    fireEvent.change(screen.getByLabelText("profile.currentPasswordLabel"), { target: { value: "oldpassword" } });
    fireEvent.change(screen.getByLabelText("profile.newPasswordLabel"), { target: { value: "newpassword" } });
    fireEvent.change(screen.getByLabelText("profile.confirmPasswordLabel"), { target: { value: "newpassword" } });
    fireEvent.click(screen.getByRole("button", { name: "profile.changePasswordButton" }));
};

describe("AccountSettings", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("closes the form and confirms after a successful change", async () => {
        apiClientMock.mockResolvedValue(undefined);

        render(<AccountSettings />);
        submitPasswordChange();

        expect(await screen.findByText("profile.passwordSuccess")).toBeInTheDocument();
        expect(screen.queryByLabelText("profile.currentPasswordLabel")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "profile.changePasswordButton" })).toBeInTheDocument();
    });

    it("keeps the form open with the error when the current password is wrong", async () => {
        apiClientMock.mockRejectedValue(Object.assign(new Error(""), { status: 400 }));

        render(<AccountSettings />);
        submitPasswordChange();

        expect(await screen.findByText("profile.currentPasswordIncorrect")).toBeInTheDocument();
        expect(screen.getByLabelText("profile.currentPasswordLabel")).toBeInTheDocument();
    });
});
