import {act, renderHook} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {useDebouncedValue} from "../../hooks/useDebouncedValue";

describe("useDebouncedValue", () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it("gives the new value only after it has stopped changing", () => {
        const {result, rerender} = renderHook(({text}) => useDebouncedValue(text, 300), {initialProps: {text: ""}});

        rerender({text: "r"});
        act(() => { vi.advanceTimersByTime(200); });
        rerender({text: "rä"}); // typed again before the 300 ms were up
        act(() => { vi.advanceTimersByTime(200); });
        expect(result.current).toBe("");

        act(() => { vi.advanceTimersByTime(100); });
        expect(result.current).toBe("rä");
    });
});
