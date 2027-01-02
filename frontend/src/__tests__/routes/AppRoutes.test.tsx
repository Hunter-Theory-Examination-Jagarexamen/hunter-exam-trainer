import { act, render, screen } from "@testing-library/react";
import {describe, it, expect, vi} from "vitest";
import {createMemoryRouter, RouterProvider} from "react-router-dom";
import {routes} from "../../routes/routes";

// Uses the app's real routes with a memory router, so the test can start at any
// address without changing the browser's location.
describe("AppRoutes - Unknown routes", () => {
    it("renders the 404 page when navigating to an unknown address", () => {
        const router = createMemoryRouter(routes, {initialEntries: ["/some-unknown-page-123"]});
        render(<RouterProvider router={router} />);
        expect(screen.getByText(/404 - Sidan hittades inte/i)).toBeInTheDocument();
        expect(router.state.location.pathname).toBe("/some-unknown-page-123");
    });
});

describe("AppRoutes - Scroll position", () => {
    it("starts a new page at the top", async () => {
        const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
        const router = createMemoryRouter(routes, {initialEntries: ["/login"]});
        render(<RouterProvider router={router} />);
        scrollTo.mockClear();

        await act(() => router.navigate("/forgot-password"));

        expect(scrollTo).toHaveBeenCalledWith(0, 0);
        scrollTo.mockRestore();
    });
});
