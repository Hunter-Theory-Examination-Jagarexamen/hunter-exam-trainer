import "../../styles/admin.css";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ADMIN_PAGES } from "./adminPages";
import { useAdminFeedbackCount } from "../../hooks/useAdminFeedbackCount";

// The row of tabs on every admin page. Pinned under the header while the page
// scrolls (admin.css); the current page is marked by NavLink ("active" class
// and aria-current="page"), also on pages below it, e.g. a participant's page.
const AdminTabs = () => {
    const { t } = useTranslation();
    const { count } = useAdminFeedbackCount();

    return (
        <nav className="admin-tabs" aria-label={t("layout.navAdmin")}>
            {ADMIN_PAGES.map(({ path, labelKey, icon: Icon }) => (
                <NavLink key={path} to={path} className="admin-tab">
                    <Icon size={18} aria-hidden="true" />
                    {t(labelKey)}
                    {path === "/admin/feedback" && count !== null && count > 0 && (
                        <span className="admin-tab-count"
                              aria-label={t("feedback.admin.unhandledCount", { count })}>
                            {count}
                        </span>
                    )}
                </NavLink>
            ))}
        </nav>
    );
};

export default AdminTabs;
