import LoginForm from "../../components/auth/LoginForm";
import TinLidLayout from "../../components/auth/TinLidLayout";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

const LoginPage = () => {
    const { t } = useTranslation();

    const [searchParams] = useSearchParams();
    const googleError = searchParams.get("error") === "google";
    const sessionExpired = searchParams.get("expired") === "1";
    const accountDeleted = searchParams.get("deleted") === "1";

    const notice = googleError ? t("auth.googleError")
        : sessionExpired ? t("auth.sessionExpired")
            : accountDeleted ? t("auth.accountDeletedSuccess")
                : null;

    return (
        <TinLidLayout>

            {/* In the form, not floating at the top of the screen, so the
                server status banner can't cover it (#188). */}
            <LoginForm notice={notice} />
        </TinLidLayout>
    );
};

export default LoginPage;
