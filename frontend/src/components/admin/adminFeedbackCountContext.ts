import { createContext } from "react";

// The number of unhandled feedback messages, shared by every admin page:
// the Feedback tab shows it, and the Feedback page refreshes it after the
// admin marks a message as handled or unhandled. Provided by
// AdminFeedbackCountProvider, read with useAdminFeedbackCount.
export interface AdminFeedbackCount {
    // null until loaded, or when loading failed (the tab then shows no number).
    count: number | null;
    refresh: () => void;
}

// Without a provider (e.g. a page rendered alone in a test) there is no number.
export const AdminFeedbackCountContext = createContext<AdminFeedbackCount>({
    count: null,
    refresh: () => {},
});
