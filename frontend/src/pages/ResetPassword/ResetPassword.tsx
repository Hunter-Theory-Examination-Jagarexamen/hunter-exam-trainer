import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Lock} from "lucide-react";
import TinLidLayout from "../../components/auth/TinLidLayout";
import {resetPassword} from "../../services/authService";

const ResetPassword = () => {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);

    useEffect(() => {
        // Keep the bearer reset token out of the address bar and browser history.
        window.history.replaceState(window.history.state, "", window.location.pathname);
    }, []);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        if (password !== confirmPassword) {
            setError(t("resetPassword.passwordMismatch"));
            return;
        }
        if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
            setError(t("resetPassword.passwordLengthError"));
            return;
        }
        setIsLoading(true);
        try {
            await resetPassword(token, password);
            setMessage(t("resetPassword.success"));  // Swedish text from sv.json, not the backend's English message (#209)
            setPassword("");
            setConfirmPassword("");
        } catch (err) {
            setError(err instanceof Error ? err.message : t("resetPassword.defaultError"));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <TinLidLayout showEmblem={false}>
            <div className="auth-form-container">
                <div className="auth-form-header">
                    <h2>{t("resetPassword.title")}</h2>
                    <p>{t("resetPassword.subtitle")}</p>
                </div>
                {/* A notice that stands on its own: wine box (#259 pattern) */}
                {!validToken && <p role="alert" className="auth-notice">{t("resetPassword.invalidToken")}</p>}
                {validToken && !message && (
                    <form onSubmit={handleSubmit}>
                        <div className="form-field">
                            <label htmlFor="password">{t("resetPassword.passwordLabel")}</label>
                            <div className="input-wrapper">
                                <Lock size={18} />
                                <input id="password" type="password" autoComplete="new-password"
                                       required minLength={8} value={password}
                                       onChange={(e) => setPassword(e.target.value)} />
                            </div>
                        </div>
                        <div className="form-field">
                            <label htmlFor="confirmPassword">{t("resetPassword.confirmPasswordLabel")}</label>
                            <div className="input-wrapper">
                                <Lock size={18} />
                                <input id="confirmPassword" type="password" autoComplete="new-password"
                                       required minLength={8} value={confirmPassword}
                                       onChange={(e) => setConfirmPassword(e.target.value)} />
                            </div>
                        </div>
                        {error && <p role="alert" className="auth-message auth-message-error">{error}</p>}
                        <button type="submit" className="btn btn-primary auth-primary-button" disabled={isLoading}>
                            {isLoading ? t("resetPassword.submittingButton") : t("resetPassword.submitButton")}
                        </button>
                    </form>
                )}
                {message && <div className="forgot-message" role="status">{message}</div>}
                <nav className="tin-links">
                    {!message && <button type="button" onClick={() => navigate("/forgot-password")}>{t("resetPassword.requestNewLink")}</button>}
                    <button type="button" onClick={() => navigate("/login")}>{t("resetPassword.backToLogin")}</button>
                </nav>
            </div>
        </TinLidLayout>
    );
};

export default ResetPassword;
