import { useRef } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "../common/Dialog";

interface QuitRoundDialogProps {
    onConfirm: () => void;
    onCancel: () => void;
    // True while the round is being finished on the server.
    isQuitting?: boolean;
}

// Asks before leaving a practice round. Escape stays in the round. Used by the page's
// quit button and when the user leaves through the menu or the back button.
const QuitRoundDialog = ({ onConfirm, onCancel, isQuitting = false }: QuitRoundDialogProps) => {
    const { t } = useTranslation();
    // The safe choice gets the focus.
    const stayRef = useRef<HTMLButtonElement>(null);

    return (
        <Dialog title={t("practice.quitTitle")} busy={isQuitting} initialFocusRef={stayRef} onClose={onCancel}>
            <p>{t("practice.quitText")}</p>
            <div className="dialog-actions">
                <button className="btn btn-secondary" onClick={onConfirm} disabled={isQuitting}>
                    {t("practice.quitConfirm")}
                </button>
                <button ref={stayRef} className="btn btn-primary" onClick={onCancel} disabled={isQuitting}>
                    {t("practice.quitCancel")}
                </button>
            </div>
        </Dialog>
    );
};

export default QuitRoundDialog;
