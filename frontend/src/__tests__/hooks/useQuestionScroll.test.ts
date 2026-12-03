// @vitest-environment jsdom
// Tests for src/hooks/useQuestionScroll.ts

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useQuestionScroll } from "../../hooks/useQuestionScroll";

// An element whose top and bottom on the screen are given.
const elementAt = (top: number, bottom: number) => {
    const element = document.createElement("div");
    element.getBoundingClientRect = () => ({ top, bottom } as DOMRect);
    element.scrollIntoView = vi.fn();
    return element;
};

describe("useQuestionScroll", () => {
    beforeEach(() => {
        window.scrollBy = vi.fn() as typeof window.scrollBy;
    });

    it("scrolls the first question's answers just above the bar", () => {
        // Answers end at 900, the bar starts at 780: 120 px hidden, plus the 8 px gap.
        const refs = [{ current: elementAt(400, 1000) }, { current: elementAt(500, 900) }, { current: elementAt(780, 840) }] as const;

        renderHook(() => useQuestionScroll(1, ...refs));

        expect(window.scrollBy).toHaveBeenCalledWith({ top: 128 });
    });

    it("scrolls a later question back into view when its start is above the screen", () => {
        const questionTop = elementAt(-200, 600);
        const refs = [{ current: questionTop }, { current: elementAt(0, 500) }, { current: elementAt(780, 840) }] as const;

        const { rerender } = renderHook(({ id }) => useQuestionScroll(id, ...refs), { initialProps: { id: 1 } });
        rerender({ id: 2 });

        expect(questionTop.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    });
});
