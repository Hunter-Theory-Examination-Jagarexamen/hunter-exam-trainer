import { useRef } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Dialog from "../common/Dialog";
import "../../styles/legal.css";

interface LegalDialogProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
}

// A pop-up for the Terms of Use and Privacy Policy, so users read them without
// leaving the registration form or the installed app. Closes with the close
// button, the Escape key, or a click outside the box.
const LegalDialog = ({ title, onClose, children }: LegalDialogProps) => {
    const { t } = useTranslation("legal");
    // The first text gets the focus: on the close button, below the long text, the
    // pop-up would open scrolled to its end.
    const firstTextRef = useRef<HTMLParagraphElement>(null);

    return (
        <Dialog title={title} initialFocusRef={firstTextRef} wide closeOnClickOutside onClose={onClose}>
            <p ref={firstTextRef} tabIndex={-1} className="legal-temporary">{t("temporaryNote")}</p>
            <div className="legal-text">{children}</div>
            <div className="dialog-actions">
                <button type="button" className="btn btn-primary" onClick={onClose}>
                    {t("close")}
                </button>
            </div>
        </Dialog>
    );
};

export default LegalDialog;
