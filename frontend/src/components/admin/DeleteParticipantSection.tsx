import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { deleteParticipant } from "../../services/adminUserService";
import { backendCode, errorStatus } from "../../services/apiErrors";
import { getGenitive } from "../../utils/swedishGenitive";
import "../../styles/admin.css";
import "../../styles/admin-delete.css";

// Our own text for a refused deletion, so the message follows the app language.
const deleteErrorKey = (failure: unknown): string => {
    if (backendCode(failure) === "WRONG_PASSWORD") return "errors.WRONG_PASSWORD";
    const status = errorStatus(failure);
    if (status === 404) return "adminUsers.detail.deleteNotFound";
    // 403: the account is an administrator now (promoted elsewhere).
    if (status === 403) return "adminUsers.detail.deleteNotParticipant";
    return "adminUsers.detail.deleteFailed";
};

interface DeleteParticipantSectionProps {
    userId: number;
    userName: string;
}

/**
 * The "delete participant account" section on a participant's detail page.
 * A dialog asks for the admin's own password, then the account and all its
 * results are deleted and the page goes back to the list, which shows whose
 * account was deleted (the name in the genitive, see getGenitive).
 */
const DeleteParticipantSection = ({ userId, userName }: DeleteParticipantSectionProps) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [password, setPassword] = useState("");
    const deletingRef = useRef(false);

    const genitiveName = getGenitive(userName, i18n.language);

    const closeDialog = useCallback(() => {
        setIsConfirming(false);
        setError(null);
        setPassword("");
    }, []);

    // Escape closes the confirmation.
    useEffect(() => {
        if (!isConfirming) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !isDeleting) closeDialog();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isConfirming, isDeleting, closeDialog]);

    const handleConfirm = async () => {
        if (deletingRef.current || !password.trim()) return;
        deletingRef.current = true;
        setError(null);
        setIsDeleting(true);
        try {
            await deleteParticipant(userId, password);
            setPassword("");
            navigate("/admin/users", {
                replace: true,
                state: { deleted: genitiveName },
            });
        } catch (failure) {
            setError(t(deleteErrorKey(failure)));
        } finally {
            deletingRef.current = false;
            setIsDeleting(false);
        }
    };

    return (
        <section className="admin-delete-zone">
            <h2>{t("adminUsers.detail.dangerZoneTitle")}</h2>
            <p>{t("adminUsers.detail.dangerZoneText")}</p>
            <button
                type="button"
                className="btn btn-danger"
                onClick={() => { setPassword(""); setError(null); setIsConfirming(true); }}
            >
                {t("adminUsers.detail.deleteButton")}
            </button>

            {isConfirming && (
                <div className="confirm-backdrop">
                    <div
                        className="confirm-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-participant-title"
                    >
                        <h2 id="delete-participant-title">
                            {t("adminUsers.detail.deleteConfirmTitle", { name: genitiveName })}
                        </h2>
                        <form onSubmit={event => { event.preventDefault(); void handleConfirm(); }}>
                            <p>
                                {t("adminUsers.detail.deleteConfirmText", { name: genitiveName })}
                            </p>
                            <div className="admin-field">
                                <label htmlFor="admin-delete-password">
                                    {t("adminUsers.detail.deletePasswordLabel")}
                                </label>
                                <p className="admin-delete-help">{t("adminUsers.detail.deletePasswordHelp")}</p>
                                <input
                                    id="admin-delete-password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={event => setPassword(event.target.value)}
                                    disabled={isDeleting}
                                />
                            </div>
                            {error && <p className="confirm-error" role="alert">{error}</p>}
                            <div className="confirm-actions">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeDialog}
                                    disabled={isDeleting}
                                >
                                    {t("adminUsers.detail.deleteConfirmCancel")}
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-danger"
                                    disabled={isDeleting || !password.trim()}
                                >
                                    {isDeleting
                                        ? t("adminUsers.detail.deleteConfirmDeleting")
                                        : t("adminUsers.detail.deleteConfirmButton")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
};

export default DeleteParticipantSection;
