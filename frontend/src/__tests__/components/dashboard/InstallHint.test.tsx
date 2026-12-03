import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import InstallHint from "../../../components/dashboard/InstallHint";
import "../../../i18n/config";

const androidPhone = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";

describe("InstallHint (Hem)", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(navigator, "userAgent", "get").mockReturnValue(androidPhone);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("stays closed after the user closes it, also on the next visit", () => {
        const {unmount} = render(<InstallHint />);
        expect(screen.getByRole("heading", {name: "Installera appen"})).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: "Stäng tipset"}));
        expect(screen.queryByRole("heading", {name: "Installera appen"})).not.toBeInTheDocument();

        unmount();
        render(<InstallHint />);
        expect(screen.queryByRole("heading", {name: "Installera appen"})).not.toBeInTheDocument();
    });
});
