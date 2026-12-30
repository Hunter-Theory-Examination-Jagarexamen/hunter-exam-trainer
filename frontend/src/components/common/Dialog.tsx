import { useEffect, useId, useLayoutEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode, RefObject, SyntheticEvent } from "react";

interface DialogProps {
    title: string;
    // Called when the user presses Escape. The parent then stops showing the pop-up.
    onClose: () => void;
    // True while the pop-up is saving or deleting something: it can't be closed then.
    busy?: boolean;
    // What gets the keyboard focus when the pop-up opens, and again after an error.
    // Without it: the first field or button.
    initialFocusRef?: RefObject<HTMLElement | null>;
    // For a large text field or long texts: a wider box, whatever its content is.
    wide?: boolean;
    // The texts, fields and buttons.
    children: ReactNode;
}

const FOCUSABLE = "input:enabled, select:enabled, textarea:enabled, button:enabled, a[href]";

// The box, heading, dimmed background and keyboard behaviour of every pop-up.
// Open for as long as it is rendered. It uses the browser's own <dialog>, which
// blocks the page behind and gives the focus back when it closes.
const Dialog = ({ title, onClose, busy = false, initialFocusRef, wide = false, children }: DialogProps) => {
    const titleId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);

    // A layout effect, because its cleanup runs while the <dialog> is still on the
    // page: the browser only gives the focus back when close() is called on it there.
    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    // Runs when the pop-up opens and each time busy changes. The fields and buttons are
    // disabled while busy and lose the focus, so the box itself holds it until they are back.
    useEffect(() => {
        const dialog = dialogRef.current;
        const target = busy
            ? dialog
            : initialFocusRef?.current ?? dialog?.querySelector<HTMLElement>(FOCUSABLE);
        target?.focus();
    }, [busy, initialFocusRef]);

    // preventDefault: the parent decides when the pop-up closes, not the browser.
    const requestClose = (event: SyntheticEvent) => {
        event.preventDefault();
        if (!busy) onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") requestClose(event);
    };

    return (
        <dialog
            ref={dialogRef}
            className={wide ? "dialog dialog-wide" : "dialog"}
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={handleKeyDown}
            // The other ways to close, such as the back gesture on Android.
            onCancel={requestClose}
        >
            <h2 id={titleId}>{title}</h2>
            {children}
        </dialog>
    );
};

export default Dialog;
