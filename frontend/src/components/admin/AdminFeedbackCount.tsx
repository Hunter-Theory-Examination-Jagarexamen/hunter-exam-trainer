import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { getAdminStats } from "../../services/adminStatsService";

// The number of unhandled feedback messages, shared by every admin page:
// the Feedback tab shows it, and the Feedback page refreshes it after the
// admin marks a message as handled or unhandled.
interface AdminFeedbackCount {
    // null until loaded, or when loading failed (the tab then shows no number).
    count: number | null;
    refresh: () => void;
}

// Without a provider (e.g. a page rendered alone in a test) there is no number.
const AdminFeedbackCountContext = createContext<AdminFeedbackCount>({
    count: null,
    refresh: () => {},
});

// Wraps the admin pages (see AdminRoute). Loads the number once when the admin
// enters the admin pages, not again on every tab switch.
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

export const useAdminFeedbackCount = () => useContext(AdminFeedbackCountContext);
