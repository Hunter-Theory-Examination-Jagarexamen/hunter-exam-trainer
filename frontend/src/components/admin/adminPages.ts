import { BookOpen, Inbox, ListChecks, Users, type LucideIcon } from "lucide-react";

// The admin pages, in tab order. The admin tabs and the sidebar's Admin link
// read this list, so a new admin page is added here only.
export interface AdminPage {
    path: string;
    // Translation key of the page's name.
    labelKey: string;
    icon: LucideIcon;
}

export const ADMIN_PAGES: AdminPage[] = [
    { path: "/admin/learners", labelKey: "layout.navLearners", icon: Users },
    { path: "/admin/feedback", labelKey: "layout.navFeedback", icon: Inbox },
    { path: "/admin/questions", labelKey: "layout.navQuestions", icon: ListChecks },
    { path: "/admin/subjects", labelKey: "layout.navSubjects", icon: BookOpen },
];

// Where "Admin" leads: the first tab, the page admins open most.
export const ADMIN_START_PATH = ADMIN_PAGES[0].path;

// True on every admin page, including the participant detail page.
export function isAdminPath(pathname: string): boolean {
    return pathname === "/admin" || pathname.startsWith("/admin/");
}
