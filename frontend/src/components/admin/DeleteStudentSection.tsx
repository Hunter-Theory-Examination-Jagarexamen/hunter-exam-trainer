import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { deleteStudent } from "../../services/adminLearnerService";
import { backendMessage, errorStatus } from "../../services/apiErrors";
import { getGenitive } from "../../utils/swedishGenitive";
import "../../styles/admin-delete.css";

interface DeleteStudentSectionProps {
    userId: number;
    userName: string;
}

/**
 * The "delete participant account" section on a participant's detail page.
 * A dialog asks for the admin's own password, then the account and all its
 * results are deleted and the page goes back to the list, which shows whose
 * account was deleted (the name in the genitive, see getGenitive).
 */
const DeleteStudentSection = ({ userId, userName }: DeleteStudentSectionProps) => {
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
            await deleteStudent(userId, password);
            setPassword("");
            navigate("/admin/learners", {
                replace: true,
                state: { deleted: genitiveName },
            });
        } catch (failure) {
            const status = errorStatus(failure);
            if (status === 400) setError(t("learnerProgress.detail.deleteIncorrectPassword"));
            else if (status === 409) setError(t("learnerProgress.detail.deletePasswordUnavailable"));
            else setError(backendMessage(failure) ?? t("learnerProgress.detail.deleteFailed"));
        } finally {
            deletingRef.current = false;
            setIsDeleting(false);
        }
    };

    return (
        <section className="admin-delete-zone">
            <h2>{t("learnerProgress.detail.dangerZoneTitle")}</h2>
            <p>{t("learnerProgress.detail.dangerZoneText")}</p>
            <button
                type="button"
                className="btn btn-danger"
                onClick={() => { setPassword(""); setError(null); setIsConfirming(true); }}
            >
                {t("learnerProgress.detail.deleteButton")}
            </button>

            {isConfirming && (
                <div className="admin-delete-backdrop">
                    <div
                        className="admin-delete-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-student-title"
                    >
                        <h2 id="delete-student-title">
                            {t("learnerProgress.detail.deleteConfirmTitle", { name: genitiveName })}
                        </h2>
                        <form onSubmit={event => { event.preventDefault(); void handleConfirm(); }}>
                            <p>
                                {t("learnerProgress.detail.deleteConfirmText", { name: genitiveName })}
                            </p>
                            <label htmlFor="admin-delete-password">
                                {t("learnerProgress.detail.deletePasswordLabel")}
                            </label>
                            <p className="admin-delete-help">{t("learnerProgress.detail.deletePasswordHelp")}</p>
                            <input
                                id="admin-delete-password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={event => setPassword(event.target.value)}
                                disabled={isDeleting}
                            />
                            {error && <p className="admin-delete-error" role="alert">{error}</p>}
                            <div className="admin-delete-actions">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeDialog}
                                    disabled={isDeleting}
                                >
                                    {t("learnerProgress.detail.deleteConfirmCancel")}
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-danger"
                                    disabled={isDeleting || !password.trim()}
                                >
                                    {isDeleting
                                        ? t("learnerProgress.detail.deleteConfirmDeleting")
                                        : t("learnerProgress.detail.deleteConfirmButton")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
};

export default DeleteStudentSection;
