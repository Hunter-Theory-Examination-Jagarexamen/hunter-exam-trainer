// Tests for src/components/statistics/ProgressBar.tsx

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgressBar from "../../../components/statistics/ProgressBar";

describe("ProgressBar", () => {

    it("shows the subject name", () => {
        // Arrange: draw the component with test data
        render(<ProgressBar subject="Viltvård" mastered={2} total={5} percentage={40} />);

        // Assert: the subject name is visible on the page
        expect(screen.getByText("Viltvård")).toBeInTheDocument();
    });

    it("shows the percentage as text", () => {
        // Arrange: draw the component with test data
        render(<ProgressBar subject="Viltvård" mastered={2} total={5} percentage={40} />);

        // Assert: the number is shown with a % sign
        expect(screen.getByText("40%")).toBeInTheDocument();
    });

    it("sets the fill width to the percentage", () => {
        // Arrange: draw the component and keep the "container" (its HTML)
        const { container } = render(<ProgressBar subject="Viltvård" mastered={2} total={5} percentage={40} />);

        // Find the coloured fill by its CSS class (it has no text to search for)
        const fill = container.querySelector(".progress-fill");

        // Assert: the fill is 40% wide
        expect(fill).toHaveStyle({ width: "40%" });
    });

    it("is a plain result card, not a button", () => {
        render(<ProgressBar subject="Viltvård" mastered={2} total={5} percentage={40} />);

        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
});
