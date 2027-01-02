import { useEffect, useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import UserProgressCard from "../../components/admin/UserProgressCard";
import RoleChangeSection from "../../components/admin/RoleChangeSection";
import PasswordResetLinkSection from "../../components/admin/PasswordResetLinkSection";
import { getUserProgress } from "../../services/adminUserService";
import { errorStatus } from "../../services/apiErrors";
import type { CurrentUserContext } from "../../types/user";
import type { UserProgress } from "../../types/userProgress";
import DeleteParticipantSection from "../../components/admin/DeleteParticipantSection.tsx";
import "../../styles/profile.css";

const UserDetailPage = () => {
    const { t } = useTranslation();
    const { userId } = useParams();
    const { user: currentUser, setUser } = useOutletContext<CurrentUserContext>();
    const [progress, setProgress] = useState<UserProgress | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getUserProgress(Number(userId))
            .then(data => { if (active) setProgress(data); })
            .catch((failure: unknown) => {
                if (active) setError(t(errorStatus(failure) === 404
                    ? "adminUsers.notFound" : "adminUsers.loadFailed"));
            });
        return () => { active = false; };
    }, [userId, t]);

    const isSelf = progress !== null && currentUser?.id === progress.userId;
    // Only participants have results to show and an account that can be deleted here.
    const isParticipant = progress?.role === "PARTICIPANT";

    // Last activity only covers what the participant shares; with nothing shared it isn't shown.
    const sharesSomething = progress !== null && (progress.mockExams !== null || progress.subjectPerformances !== null);
    const sharesAll = progress !== null && progress.mockExams !== null && progress.subjectPerformances !== null;

    const lastActivity = (at: string | null) => {
        if (at) return new Date(at).toLocaleDateString("sv-SE");
        return t(sharesAll ? "adminUsers.never" : "adminUsers.noSharedActivity");
    };

    const handleRoleChanged = (role: UserProgress["role"]) => {
        setProgress(previous => previous ? { ...previous, role } : previous);
        // Stepped down: with the new role, AdminRoute sends the user to Hem.
        if (isSelf && currentUser) setUser({ ...currentUser, role });
    };

    return (
        <div className="statistics">
            <p>
                <Link className="btn btn-secondary" to="/admin/users">
                    <ArrowLeft size={18} aria-hidden="true" />
                    {t("adminUsers.backToList")}
                </Link>
            </p>

            {!progress && !error && <p role="status">{t("adminUsers.loadingOne")}</p>}
            {error && <p role="alert">{error}</p>}

            {progress && <>
                {/* Who the page is about. The name is the page's heading, but looks
                    like the other cards' headings. Email and role are the same rows as on Profil. */}
                <section className="card user-details">
                    <h1 className="user-name">{progress.fullName}</h1>
                    <div className="profile-row">
                        <span>{t("profile.emailLabel")}</span>
                        <strong>{progress.email}</strong>
                    </div>
                    <div className="profile-row">
                        <span>{t("profile.roleLabel")}</span>
                        <strong className="user-role">{t(`common.roles.${progress.role}`)}</strong>
                    </div>
                    {isParticipant && sharesSomething && (
                        <div className="profile-row user-last-activity">
                            <span>{t("adminUsers.lastActivity")}</span>
                            <strong>{lastActivity(progress.lastActivityAt)}</strong>
                        </div>
                    )}
                </section>
                {isParticipant && <UserProgressCard progress={progress} />}
                <RoleChangeSection
                    userId={progress.userId}
                    userName={progress.fullName}
                    role={progress.role}
                    isSelf={isSelf}
                    onRoleChanged={handleRoleChanged}
                />
                <PasswordResetLinkSection
                    userId={progress.userId}
                    userName={progress.fullName}
                    email={progress.email}
                />
                {isParticipant && (
                    <DeleteParticipantSection userId={progress.userId} userName={progress.fullName} />
                )}
            </>}
        </div>
    );
};

export default UserDetailPage;
