import {act, renderHook, waitFor} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import apiClient from "../../api/apiClient";
import {useApiData} from "../../hooks/useApiData";

vi.mock("../../api/apiClient", () => ({default: vi.fn()}));

beforeEach(() => { vi.resetAllMocks(); });

describe("useApiData", () => {
    it("loads the same endpoint again on reload, and keeps the old data meanwhile", async () => {
        vi.mocked(apiClient).mockResolvedValueOnce("first");
        const {result} = renderHook(() => useApiData("/api/things", "Failed", ""));
        await waitFor(() => expect(result.current.data).toBe("first"));

        let answer!: (value: string) => void;
        vi.mocked(apiClient).mockReturnValueOnce(new Promise(resolve => { answer = resolve; }));
        act(() => result.current.reload());
        expect(result.current.isLoading).toBe(true);
        expect(result.current.data).toBe("first");

        await act(async () => answer("second"));
        expect(result.current.data).toBe("second");
        expect(result.current.isLoading).toBe(false);
    });

    it("ignores an answer that arrives after the endpoint has changed", async () => {
        const answers: Record<string, (value: string) => void> = {};
        vi.mocked(apiClient).mockImplementation(endpoint =>
            new Promise<unknown>(resolve => { answers[endpoint] = resolve; }) as Promise<never>);
        const {result, rerender} = renderHook(({endpoint}) => useApiData(endpoint, "Failed", ""),
            {initialProps: {endpoint: "/old"}});
        rerender({endpoint: "/new"});

        await act(async () => answers["/new"]("new"));
        await act(async () => answers["/old"]("old"));
        expect(result.current.data).toBe("new");
    });
});
