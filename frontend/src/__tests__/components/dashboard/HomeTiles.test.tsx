import {describe, expect, it} from "vitest";
import {render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import HomeTiles from "../../../components/dashboard/HomeTiles";
import "../../../i18n/config";

const tiles = [
    {name: "Quiz", href: "/practice"},
    {name: "Övningsprov", href: "/mockexam"},
    {name: "Statistik", href: "/statistics"},
    {name: "Profil", href: "/profile"},
];

describe("HomeTiles (Hem)", () => {
    it.each(tiles)("the $name tile links to $href (#264)", ({name, href}) => {
        render(
            <MemoryRouter>
                <HomeTiles />
            </MemoryRouter>,
        );

        const link = screen.getByRole("link", {name});

        expect(link).toHaveAttribute("href", href);
    });

    it("names its navigation, so screen readers can tell it from the sidebar menu", () => {
        render(
            <MemoryRouter>
                <HomeTiles />
            </MemoryRouter>,
        );

        expect(screen.getByRole("navigation", {name: "Genvägar"})).toBeInTheDocument();
    });
});
