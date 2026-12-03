import "../../styles/profile.css";
import { Lock } from "lucide-react";
import { useState } from "react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../../api/apiClient.ts";
import { PASSWORD_ERROR_KEYS, passwordProblem } from "../../utils/password.ts";
import { errorStatus, isServerUnreachable } from "../../services/apiErrors.ts";

const AccountSettings = () => {
    const { t } = useTranslation();

    const [showChangePassword, setShowChangePassword] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleChangePassword = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setMessage("");
        setError("");

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError(t("errors.MISSING_FIELDS"));
            return;
        }

        if (newPassword !== confirmPassword) {
            setError(t("profile.passwordMismatch"));
            return;
        }

        const problem = passwordProblem(newPassword);
        if (problem) {
            setError(t(PASSWORD_ERROR_KEYS[problem]));
            return;
        }

        try {
            setIsLoading(true);

            await apiClient("/api/users/me/password", {
                method: "PUT",
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });
            // Done: close the form and show the confirmation in its place.
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setShowChangePassword(false);
            setMessage(t("profile.passwordSuccess"));
        }
        catch (error) {
            console.error("Failed to change password:", error);
            // The form checks the new password before sending, so a 400 here
            // means the current password was wrong.
            if (isServerUnreachable(error)) {
                setError(t("serverStatus.error"));
            } else if (errorStatus(error) === 400) {
                setError(t("profile.currentPasswordIncorrect"));
            } else {
                setError(t("profile.defaultPasswordError"));
            }
        }
        finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => {
        setShowChangePassword(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setMessage("");
        setError("");
    };

    return (
        <section className="profile-section">
            <h2>{t("profile.accountSettingsTitle")}</h2>

            <div className="profile-card account-settings">

                {!showChangePassword && message && (
                    <p className="password-success" role="status">
                        {message}
                    </p>
                )}

                {!showChangePassword && (
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                            setMessage("");
                            setShowChangePassword(true);
                        }}
                    >
                        <Lock size={16}/>
                        {t("profile.changePasswordButton")}
                    </button>
                )}

                {showChangePassword && (
                    <form
                        className="change-password-form"
                        onSubmit={handleChangePassword}
                        noValidate
                    >
                        <div className="form-group">
                            <label htmlFor="currentPassword">
                                {t("profile.currentPasswordLabel")}
                            </label>
                            <input
                                id="currentPassword"
                                type="password"
                                value={currentPassword}
                                onChange={(event) =>
                                    setCurrentPassword(event.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="newPassword">
                                {t("profile.newPasswordLabel")}
                            </label>
                            <input
                                id="newPassword"
                                type="password"
                                value={newPassword}
                                onChange={(event) =>
                                    setNewPassword(event.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="confirmPassword">
                                {t("profile.confirmPasswordLabel")}
                            </label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(event) =>
                                    setConfirmPassword(event.target.value)
                                }
                                required
                            />
                        </div>

                        {error && (
                            <p className="password-error">
                                {error}
                            </p>
                        )}

                        <div className="change-password-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleCancel}
                                disabled={isLoading}
                            >
                                {t("profile.cancelButton")}
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={isLoading}
                            >
                                {isLoading ? t("profile.changingButton") : t("profile.changePasswordButton")}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
};

export default AccountSettings;
