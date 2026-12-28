import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useExamBookmarks } from "../../hooks/useExamBookmarks";

describe("useExamBookmarks", () => {

    it("starts empty", () => {
        const { result } = renderHook(() => useExamBookmarks());
        expect(result.current.bookmarks.size).toBe(0);
    });

    it("toggles a bookmark on and off", () => {
        const { result } = renderHook(() => useExamBookmarks());

        act(() => result.current.toggleBookmark(5));
        expect(result.current.isBookmarked(5)).toBe(true);

        act(() => result.current.toggleBookmark(5));
        expect(result.current.isBookmarked(5)).toBe(false);
    });
});
