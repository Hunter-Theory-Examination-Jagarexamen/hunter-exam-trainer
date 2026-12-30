import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dialog from "../../../components/common/Dialog";

// A page with a button that opens a pop-up. "Save" keeps it busy until the test
// calls failSaving(), which shows an error, like a wrong password does.
let failSaving: () => void;

const TestPage = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const passwordRef = useRef<HTMLInputElement>(null);

    const save = async () => {
        setBusy(true);
        await new Promise<void>(resolve => { failSaving = resolve; });
        setError("Wrong password");
        setBusy(false);
    };

    return (
        <>
            <button onClick={() => setIsOpen(true)}>Open</button>
            {isOpen && (
                <Dialog title="Delete?" busy={busy} initialFocusRef={passwordRef} onClose={() => setIsOpen(false)}>
                    <button disabled={busy}>Help</button>
                    <input aria-label="Password" ref={passwordRef} disabled={busy} />
                    {error && <p role="alert">{error}</p>}
                    <button disabled={busy} onClick={save}>Save</button>
                </Dialog>
            )}
        </>
    );
};

const openDialog = async () => {
    render(<TestPage />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
};

describe("Dialog", () => {
    it("is named by its title", async () => {
        await openDialog();

        expect(screen.getByRole("dialog", { name: "Delete?" })).toBeInTheDocument();
    });

    it("moves the focus into the pop-up, and back when Escape closes it", async () => {
        await openDialog();
        expect(screen.getByLabelText("Password")).toHaveFocus();

        await userEvent.keyboard("{Escape}");

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
    });

    it("focuses the first field or button when nothing else is chosen", () => {
        render(<Dialog title="Leave?" onClose={() => {}}><button>Stay</button><button>Leave</button></Dialog>);

        expect(screen.getByRole("button", { name: "Stay" })).toHaveFocus();
    });

    it("stays open on Escape while saving, and keeps the focus after an error", async () => {
        await openDialog();
        await userEvent.click(screen.getByRole("button", { name: "Save" }));
        expect(screen.getByRole("dialog")).toHaveFocus();

        await userEvent.keyboard("{Escape}");
        expect(screen.getByRole("dialog")).toBeInTheDocument();

        failSaving();
        expect(await screen.findByRole("alert")).toHaveTextContent("Wrong password");
        expect(screen.getByLabelText("Password")).toHaveFocus();
    });
});
