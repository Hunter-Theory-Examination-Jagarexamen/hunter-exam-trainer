import {Navigate, Outlet, useOutletContext} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {UserRole, type CurrentUserState} from "../../types/user";
import {AdminFeedbackCountProvider} from "../admin/AdminFeedbackCount";
import AdminTabs from "../admin/AdminTabs";

const AdminRoute = () => {
    const { t } = useTranslation();
    const {user, isLoading, error} = useOutletContext<CurrentUserState>();

    if (isLoading) return <p role="status">{t("common.loadingUserDetails")}</p>;
    if (error) return <p role="alert">{error}</p>;
    if (user?.role !== UserRole.ADMIN) return <Navigate to="/dashboard" replace />;

    // Forward the current user to admin sub-pages (LearnerDetailPage needs it
    // to detect self-demotion); react-router's Outlet does not chain contexts.
    // The tabs sit above every admin page, in the same place on each.
    // The unhandled feedback number is shared by all admin pages (the Feedback tab).
    return (
        <AdminFeedbackCountProvider>
            <AdminTabs />
            <Outlet context={{user, isLoading, error}} />
        </AdminFeedbackCountProvider>
    );
};

export default AdminRoute;
