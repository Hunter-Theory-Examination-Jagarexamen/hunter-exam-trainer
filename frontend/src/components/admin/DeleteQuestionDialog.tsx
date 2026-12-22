import {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {deleteQuestion, questionMutationError} from "../../services/adminQuestionService";
import {errorStatus} from "../../services/apiErrors";
import type {Question} from "../../types/question";

interface Props {
    question: Question;
    onDeleted: () => void;
    onCancel: () => void;
}

// Asks the admin to confirm, over a dimmed page, then deletes the question. Stays
// open with an error text when it couldn't be deleted. Escape cancels.
const DeleteQuestionDialog = ({question, onDeleted, onCancel}: Props) => {
    const {t} = useTranslation();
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
            await deleteQuestion(question.id);
            onDeleted();
        } catch (error: unknown) {
            // 409: the question has been used in a round, so it can only be archived.
            setError(errorStatus(error) === 409 ? t("questionBank.errors.inUse") : questionMutationError(error));
        } finally {
            pending.current = false;
            setSubmitting(false);
        }
    }

    return <div className="confirm-backdrop">
        <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-question-title">
            <h2 id="delete-question-title">{t("questionBank.deleteTitle", {id: question.id})}</h2>
            <p>{question.questionText}</p>
            <p>{t("questionBank.deleteWarning")}</p>
            {error && <p role="alert" className="confirm-error">{error}</p>}
            <div className="confirm-actions">
                <button autoFocus type="button" className="btn btn-secondary" disabled={submitting} onClick={onCancel}>
                    {t("questionBank.cancelDeletion")}</button>
                <button type="button" className="btn btn-danger" disabled={submitting} onClick={confirmDelete}>
                    {submitting ? t("questionBank.deleting") : t("questionBank.confirmDeletion")}</button>
            </div>
        </div>
    </div>;
};

export default DeleteQuestionDialog;
