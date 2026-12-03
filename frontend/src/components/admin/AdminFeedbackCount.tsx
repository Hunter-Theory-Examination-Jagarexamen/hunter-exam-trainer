import { type ReactNode, useCallback, useEffect, useState } from "react";
import { getAdminStats } from "../../services/adminStatsService";
import { AdminFeedbackCountContext } from "./adminFeedbackCountContext";

// Wraps the admin pages (see AdminRoute). Loads the unhandled feedback number
// once when the admin enters the admin pages, not again on every tab switch.
export const AdminFeedbackCountProvider = ({ children }: { children: ReactNode }) => {
    const [count, setCount] = useState<number | null>(null);

    const refresh = useCallback(() => {
        getAdminStats()
            .then(stats => setCount(stats.unhandledFeedbackCount))
            // The number is only a hint: on failure the tab shows none.
            .catch(() => setCount(null));
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    return (
        <AdminFeedbackCountContext.Provider value={{ count, refresh }}>
            {children}
        </AdminFeedbackCountContext.Provider>
    );
};
