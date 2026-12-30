// Tests for src/components/legal/LegalDialog.tsx

import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LegalDialog from "../../../components/legal/LegalDialog";

function renderDialog(onClose = vi.fn()) {
    render(
        <LegalDialog title="Användarvillkor" onClose={onClose}>
            <p>Some legal text</p>
        </LegalDialog>
    );
    return onClose;
}

describe("LegalDialog", () => {

    it("shows the title, the temporary note and the text", () => {
        renderDialog();

        expect(screen.getByRole("dialog", { name: "Användarvillkor" })).toBeInTheDocument();
        expect(screen.getByText(/Tillfällig version/)).toBeInTheDocument();
        expect(screen.getByText("Some legal text")).toBeInTheDocument();
    });

    it("closes with the close button", async () => {
        const onClose = renderDialog();

        await userEvent.click(screen.getByRole("button", { name: "Stäng" }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("closes with the Escape key", async () => {
        const onClose = renderDialog();

        await userEvent.keyboard("{Escape}");

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("starts at the top of the text, not at the close button below it", () => {
        renderDialog();

        expect(screen.getByText(/Tillfällig version/)).toHaveFocus();
    });

    it("closes on a click outside the box, but not inside it", async () => {
        const onClose = renderDialog();
        const dialog = screen.getByRole("dialog");

        dialog.getBoundingClientRect = () => new DOMRect(100, 100, 300, 200);

        await userEvent.click(screen.getByText("Some legal text"));
        fireEvent.click(dialog, { clientX: 110, clientY: 110 });   // the box's padding
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.click(dialog, { clientX: 50, clientY: 110 });    // the dimmed background
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
