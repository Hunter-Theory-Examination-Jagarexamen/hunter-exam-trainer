import { useContext } from "react";
import { AdminFeedbackCountContext } from "../components/admin/adminFeedbackCountContext";

// The unhandled feedback number and a way to load it again (see AdminFeedbackCountProvider).
export const useAdminFeedbackCount = () => useContext(AdminFeedbackCountContext);
