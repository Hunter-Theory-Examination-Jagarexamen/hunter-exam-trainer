import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { createPasswordResetLink } from "../../services/adminUserService";
import { errorStatus } from "../../services/apiErrors";
import type { PasswordResetLink } from "../../types/userProgress";
import Dialog from "../common/Dialog";
import "../../styles/admin.css";
import "../../styles/feedback.css";

interface PasswordResetLinkSectionProps {
    userName: string;
    userId: number;
    email: string;
}

/**
 * "Help to log in" on the participant detail page, for when the reset email
 * does not arrive. After a confirmation the admin gets a one-time reset link
 * (30 minutes) to pass on: copied, or sent from the admin's own mail program
 * through a mailto: link. The user then sets their own password on the
 * normal reset page, so the admin never knows it.
 */
const PasswordResetLinkSection = ({ userName, userId, email }: PasswordResetLinkSectionProps) => {
    const { t, i18n } = useTranslation();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resetLink, setResetLink] = useState<PasswordResetLink | null>(null);
    const [copied, setCopied] = useState(false);
    const linkInputRef = useRef<HTMLInputElement>(null);

    const handleConfirm = async () => {
        if (isCreating) return;
        setError(null);
        setIsCreating(true);
        try {
            setResetLink(await createPasswordResetLink(userId));
            setCopied(false);
            setIsConfirming(false);
        } catch (failure) {
            // Our own texts by status, so the message follows the app language.
            const status = errorStatus(failure);
            setError(t(status === 404
                ? "adminUsers.detail.resetLinkNotFound"
                : status === 400
                    ? "adminUsers.detail.resetLinkNoPasswordLogin"
                    : "adminUsers.detail.resetLinkFailed"));
        } finally {
            setIsCreating(false);
        }
    };

    const handleCopy = async () => {
        if (!resetLink) return;
        try {
            await navigator.clipboard.writeText(resetLink.link);
            setCopied(true);
        } catch {
            // No clipboard access (e.g. plain http): select the link so the admin can copy it by hand.
            linkInputRef.current?.select();
        }
    };

    const expiresAt = resetLink && new Date(resetLink.expiresAt)
        .toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" });

    const mailtoHref = resetLink && `mailto:${email}`
        + `?subject=${encodeURIComponent(t("adminUsers.detail.resetLinkMailSubject"))}`
        + `&body=${encodeURIComponent(t("adminUsers.detail.resetLinkMailBody",
            { name: userName, link: resetLink.link, time: expiresAt }))}`;

    return (
        <section className="role-change">
            <h2>{t("adminUsers.detail.resetLinkTitle")}</h2>
            <p>{t("adminUsers.detail.resetLinkText")}</p>

            {resetLink && (
                <div className="reset-link-box">
                    <label htmlFor="reset-link">
                        {t("adminUsers.detail.resetLinkLabel", { time: expiresAt })}
                    </label>
                    <input
                        id="reset-link"
                        ref={linkInputRef}
                        type="text"
                        readOnly
                        value={resetLink.link}
                        onFocus={event => event.target.select()}
                    />
                    <div className="feedback-actions">
                        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
                            {copied
                                ? t("adminUsers.detail.resetLinkCopied")
                                : t("adminUsers.detail.resetLinkCopy")}
                        </button>
                        <a className="btn btn-primary" href={mailtoHref ?? undefined}>
                            {t("adminUsers.detail.resetLinkEmail")}
                        </a>
                    </div>
                </div>
            )}

            <button
                type="button"
                // Once there is a link, sending it is the main thing to do.
                className={resetLink ? "btn btn-secondary" : "btn btn-primary"}
                onClick={() => { setError(null); setIsConfirming(true); }}
            >
                {t(resetLink
                    ? "adminUsers.detail.resetLinkNewButton"
                    : "adminUsers.detail.resetLinkButton")}
            </button>

            {isConfirming && (
                <Dialog
                    title={t("adminUsers.detail.resetLinkConfirmTitle", { name: userName })}
                    busy={isCreating}
                    onClose={() => setIsConfirming(false)}
                >
                    <p>{t("adminUsers.detail.resetLinkConfirmText", { name: userName })}</p>
                    {error && <p className="dialog-error" role="alert">{error}</p>}
                    <div className="dialog-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setIsConfirming(false)}
                            disabled={isCreating}
                        >
                            {t("adminUsers.detail.resetLinkCancel")}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleConfirm}
                            disabled={isCreating}
                        >
                            {isCreating
                                ? t("adminUsers.detail.resetLinkCreating")
                                : t("adminUsers.detail.resetLinkConfirmButton")}
                        </button>
                    </div>
                </Dialog>
            )}
        </section>
    );
};

export default PasswordResetLinkSection;
