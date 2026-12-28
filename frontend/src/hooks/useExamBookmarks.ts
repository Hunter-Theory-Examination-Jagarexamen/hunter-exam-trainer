import { useCallback, useState } from "react";

/**
 * The questions the user has bookmarked in the running mock exam.
 *
 * <p>
 * Kept only while the exam page is open: every visit to the page starts a
 * new exam. Not sent to the server; bookmarks only affect the UI (the
 * overview and the list on the result page).
 *
 * @returns the bookmarked question ids and helpers to toggle / query
 */
export const useExamBookmarks = () => {

    const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());

    const toggleBookmark = useCallback((questionId: number) => {
        setBookmarks((previous) => {
            const next = new Set(previous);
            if (next.has(questionId)) {
                next.delete(questionId);
            } else {
                next.add(questionId);
            }
            return next;
        });
    }, []);

    const isBookmarked = useCallback(
        (questionId: number) => bookmarks.has(questionId),
        [bookmarks]
    );

    return { bookmarks, toggleBookmark, isBookmarked };
};
