import {useEffect} from "react";
import {useNavigate, useSearchParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import TinLidLayout from "../../components/auth/TinLidLayout";

const OAuth2RedirectPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = searchParams.get("token");

    useEffect(() => {

        if (token) {
            localStorage.setItem("token", token);
            navigate("/dashboard", {replace: true});
            return;
        }

        navigate("/login", {replace: true});

    }, [token, navigate]);

    return (
        <TinLidLayout showEmblem={false}>
            <div className="auth-form-container">
                <div className="auth-form-header">
                    <p role="status">{t("auth.signingIn")}</p>
                </div>
            </div>
        </TinLidLayout>
    );
};

export default OAuth2RedirectPage;
