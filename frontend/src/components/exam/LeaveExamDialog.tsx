import { useRef } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "../common/Dialog";

interface LeaveExamDialogProps {
    onConfirm: () => void;
    onCancel: () => void;
    // True while the exam is being ended on the server.
    isLeaving?: boolean;
    // Set when ending the exam failed; shown so the user can retry or stay.
    error?: string | null;
    // After a failed try: the confirm button becomes "Leave anyway".
    leaveAnyway?: boolean;
    hasUnsaved?: boolean;
}

// Asks before leaving a running mock exam through the menu or the back
// button. Confirming ends the exam on the server without scoring it. Escape stays.
const LeaveExamDialog = ({ onConfirm, onCancel, isLeaving = false, error, leaveAnyway = false, hasUnsaved = false }: LeaveExamDialogProps) => {
    const { t } = useTranslation();
    // The safe choice gets the focus.
    const stayRef = useRef<HTMLButtonElement>(null);

    return (
        <Dialog title={t("exam.leave.title")} busy={isLeaving} initialFocusRef={stayRef} onClose={onCancel}>
            <p>{t("exam.leave.text")}</p>
            {hasUnsaved && <p role="alert">{t("exam.unsavedLeave")}</p>}
            {error && <p role="alert" className="dialog-error">{error}</p>}
            <div className="dialog-actions">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onConfirm}
                    disabled={isLeaving}
                >
                    {leaveAnyway ? t("exam.leave.confirmAnyway") : t("exam.leave.confirm")}
                </button>
                <button
                    ref={stayRef}
                    type="button"
                    className="btn btn-primary"
                    onClick={onCancel}
                    disabled={isLeaving}
                >
                    {t("exam.leave.stay")}
                </button>
            </div>
        </Dialog>
    );
};

export default LeaveExamDialog;
