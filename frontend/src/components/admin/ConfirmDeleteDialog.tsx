import {useEffect, useId, useRef, useState} from "react";
import type {ReactNode} from "react";
import {useTranslation} from "react-i18next";

interface Props {
    title: string;
    // What the pop-up says between its title and its buttons.
    children: ReactNode;
    confirmText: string;
    // Deletes the thing. A failure (a rejected promise) keeps the pop-up open.
    onDelete: () => Promise<unknown>;
    // The text to show for a failure.
    errorText: (error: unknown) => string;
    onDeleted: () => void;
    onCancel: () => void;
}

// Asks the admin to confirm, over a dimmed page, then deletes. Stays open with an
// error text when it couldn't be deleted. Escape cancels.
const ConfirmDeleteDialog = ({title, children, confirmText, onDelete, errorText, onDeleted, onCancel}: Props) => {
    const {t} = useTranslation();
    const titleId = useId();
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    // Stops a second click that comes before the button is drawn as disabled.
    const pending = useRef(false);

    // The button that opened the dialog gets the focus back when it closes, so a
    // cancelled deletion leaves the admin at the same place in the list.
    const [opener] = useState(() => document.activeElement);
    useEffect(() => () => {
        if (opener instanceof HTMLElement) opener.focus();
    }, [opener]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !pending.current) onCancel();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onCancel]);

    async function confirmDelete() {
        if (pending.current) return;
        pending.current = true;
        setSubmitting(true);
        setError("");
        try {
            await onDelete();
            onDeleted();
        } catch (error: unknown) {
            setError(errorText(error));
        } finally {
            pending.current = false;
            setSubmitting(false);
        }
    }

    return <div className="confirm-backdrop">
        <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <h2 id={titleId}>{title}</h2>
            {children}
            {error && <p role="alert">{error}</p>}
            <div className="confirm-actions">
                <button autoFocus type="button" className="btn btn-secondary" disabled={submitting} onClick={onCancel}>
                    {t("common.cancel")}</button>
                <button type="button" className="btn btn-danger" disabled={submitting} onClick={confirmDelete}>
                    {submitting ? t("common.deleting") : confirmText}</button>
            </div>
        </div>
    </div>;
};

export default ConfirmDeleteDialog;
