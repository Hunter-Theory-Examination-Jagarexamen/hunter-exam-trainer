import { useState } from "react";
import { useTranslation } from "react-i18next";
import { updateUserRole } from "../../services/adminUserService";
import { backendCode, errorStatus } from "../../services/apiErrors";
import Dialog from "../common/Dialog";
import "../../styles/admin.css";

type Role = "PARTICIPANT" | "ADMIN";

// Our own text for a refused role change, so the message follows the app
// language: by the backend's code first, then by HTTP status.
const roleChangeErrorKey = (failure: unknown): string => {
    const code = backendCode(failure);
    if (code === "WRONG_PASSWORD") return "errors.WRONG_PASSWORD";
    if (code === "LAST_ADMIN") return "adminUsers.detail.roleChangeLastAdmin";
    const status = errorStatus(failure);
    if (status === 404) return "adminUsers.detail.roleChangeNotFound";
    // The other 409: the user already has the requested role (changed elsewhere).
    if (status === 409) return "adminUsers.detail.roleChangeAlreadyDone";
    return "adminUsers.detail.roleChangeFailed";
};

interface RoleChangeSectionProps {
    userId: number;
    userName: string;
    role: Role;
    /** True when the signed-in administrator is looking at their own account. */
    isSelf: boolean;
    onRoleChanged: (role: Role) => void;
}

/**
 * "Make admin" / "Make participant" on the participant detail page.
 * <p>
 * The action always asks for confirmation first (the dialog explains that
 * administrators can see participants' information and results), and the
 * request is only sent from that dialog. While the request is pending its
 * buttons are disabled, so a double click cannot send it twice.
 * <p>
 * On their own page an administrator can step down. That dialog warns that
 * access is lost right away and asks for their password; the backend refuses
 * it for the last administrator (409).
 */
const RoleChangeSection = ({
    userId,
    userName,
    role,
    isSelf,
    onRoleChanged,
}: RoleChangeSectionProps) => {
    const { t } = useTranslation();
    const promoting = role === "PARTICIPANT";
    const steppingDown = isSelf && !promoting;

    const [isConfirming, setIsConfirming] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [password, setPassword] = useState("");

    const closeDialog = () => {
        setIsConfirming(false);
        setError(null);
        setPassword("");
    };

    const handleConfirm = async () => {
        if (isSaving || (steppingDown && !password.trim())) return;
        setError(null);
        setIsSaving(true);
        try {
            const nextRole: Role = promoting ? "ADMIN" : "PARTICIPANT";
            await updateUserRole(userId, nextRole, steppingDown ? password : undefined);
            setPassword("");
            if (!steppingDown) setSuccess(t(
                promoting
                    ? "adminUsers.detail.promoteSuccess"
                    : "adminUsers.detail.demoteSuccess",
                { name: userName }
            ));
            setIsConfirming(false);
            // The page shows the new role right away; the list re-reads its
            // roles (admins first) the next time it is opened.
            onRoleChanged(nextRole);
        } catch (failure) {
            setError(t(roleChangeErrorKey(failure)));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className="page-section card role-change">
            <h2>{t("adminUsers.detail.roleChangeTitle")}</h2>

            {success && <p className="success-banner" role="status">{success}</p>}

            <button
                type="button"
                className="btn btn-primary"
                onClick={() => { setError(null); setIsConfirming(true); }}
            >
                {t(promoting
                    ? "adminUsers.detail.promoteButton"
                    : steppingDown
                        ? "adminUsers.detail.stepDownButton"
                        : "adminUsers.detail.demoteButton")}
            </button>

            {isConfirming && (
                <Dialog
                    title={t(
                        promoting
                            ? "adminUsers.detail.promoteConfirmTitle"
                            : steppingDown
                                ? "adminUsers.detail.stepDownConfirmTitle"
                                : "adminUsers.detail.demoteConfirmTitle",
                        { name: userName }
                    )}
                    busy={isSaving}
                    onClose={closeDialog}
                >
                    <p>
                        {t(
                            promoting
                                ? "adminUsers.detail.promoteConfirmText"
                                : steppingDown
                                    ? "adminUsers.detail.stepDownConfirmText"
                                    : "adminUsers.detail.demoteConfirmText",
                            { name: userName }
                        )}
                    </p>
                    {steppingDown && (
                        <div className="admin-field">
                            <label htmlFor="step-down-password">
                                {t("adminUsers.detail.stepDownPasswordLabel")}
                            </label>
                            <input
                                id="step-down-password"
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={event => setPassword(event.target.value)}
                                onKeyDown={event => { if (event.key === "Enter") void handleConfirm(); }}
                                disabled={isSaving}
                            />
                        </div>
                    )}
                    {error && <p className="dialog-error" role="alert">{error}</p>}
                    <div className="dialog-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={closeDialog}
                            disabled={isSaving}
                        >
                            {t("adminUsers.detail.roleConfirmCancel")}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleConfirm}
                            disabled={isSaving || (steppingDown && !password.trim())}
                        >
                            {isSaving
                                ? t("adminUsers.detail.roleSaving")
                                : t(
                                    promoting
                                        ? "adminUsers.detail.promoteConfirmButton"
                                        : steppingDown
                                            ? "adminUsers.detail.stepDownConfirmButton"
                                            : "adminUsers.detail.demoteConfirmButton"
                                )}
                        </button>
                    </div>
                </Dialog>
            )}
        </section>
    );
};

export default RoleChangeSection;
