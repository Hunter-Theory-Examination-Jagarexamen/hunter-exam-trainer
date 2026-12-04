import {afterEach, describe, expect, it, vi} from "vitest";
import {getAdminStats} from "../../services/adminStatsService";

afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

describe("Admin stats service HTTP contract", () => {
    it("requests the admin stats endpoint with the authenticated client", async () => {
        localStorage.setItem("token", "admin-token");
        const response = {questionCount: 42, subjectCount: 5, studentCount: 17};
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(response),
            {status: 200, headers: {"Content-Type": "application/json"}}));
        vi.stubGlobal("fetch", fetchMock);

        const result = await getAdminStats();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/api/admin/stats`);
        expect(options.headers.get("Authorization")).toBe("Bearer admin-token");
        expect(result).toEqual(response);
    });
});
