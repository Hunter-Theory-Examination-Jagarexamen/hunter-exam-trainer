import {useRef, useState} from "react";
import type {ReactNode} from "react";
import {useTranslation} from "react-i18next";
import Dialog from "../common/Dialog";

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

// Asks the admin to confirm, then deletes. Stays open with an error text when it
// couldn't be deleted. Escape cancels.
const ConfirmDeleteDialog = ({title, children, confirmText, onDelete, errorText, onDeleted, onCancel}: Props) => {
    const {t} = useTranslation();
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    // Stops a second click that comes before the button is drawn as disabled.
    const pending = useRef(false);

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

    // Cancel comes first, so the safe choice gets the focus.
    return <Dialog title={title} busy={submitting} onClose={onCancel}>
        {children}
        {error && <p className="dialog-error" role="alert">{error}</p>}
        <div className="dialog-actions">
            <button type="button" className="btn btn-secondary" disabled={submitting} onClick={onCancel}>
                {t("common.cancel")}</button>
            <button type="button" className="btn btn-danger" disabled={submitting} onClick={confirmDelete}>
                {submitting ? t("common.deleting") : confirmText}</button>
        </div>
    </Dialog>;
};

export default ConfirmDeleteDialog;
