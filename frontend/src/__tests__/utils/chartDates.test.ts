import { describe, expect, it } from "vitest";
import { dateLocale, fullDate, shortDate, xAxisLabels } from "../../utils/chartDates";

/** {@code count} ISO dates from {@code first}, {@code step} days apart. */
const dates = (first: string, count: number, step = 1): string[] => {
    const start = new Date(`${first}T00:00:00Z`).getTime();
    return Array.from({ length: count }, (_, index) =>
        new Date(start + index * step * 86_400_000).toISOString().slice(0, 10)
    );
};

describe("xAxisLabels", () => {
    it("labels the Mondays of daily points, the month only once", () => {
        // 4 weeks, Monday 2 Nov to Sunday 29 Nov
        const labels = xAxisLabels(dates("2026-11-02", 28), "sv-SE");

        expect([...labels.keys()]).toEqual(["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"]);
        expect([...labels.values()]).toEqual(["2 nov", "9", "16", "23"]);
    });

    it("names the month again where a new month starts", () => {
        // Monday 26 Oct to Sunday 15 Nov
        const labels = xAxisLabels(dates("2026-10-26", 21), "sv-SE");

        expect([...labels.values()]).toEqual(["26 okt", "2 nov", "9"]);
    });

    it("labels every third of 12 weekly points, the current week included", () => {
        // 11 Sundays from 13 Sep, then the current (unfinished) week ending Wednesday 25 Nov
        const weekly = [...dates("2026-09-13", 11, 7), "2026-11-25"];

        const labels = xAxisLabels(weekly, "sv-SE");

        expect([...labels.keys()]).toEqual(["2026-09-27", "2026-10-18", "2026-11-08", "2026-11-25"]);
        expect([...labels.values()]).toEqual(["27 sep", "18 okt", "8 nov", "25"]);
    });

    it("labels every second of 8 weekly points", () => {
        const labels = xAxisLabels(dates("2026-10-11", 8, 7), "sv-SE");

        expect(labels.size).toBe(4);
        expect([...labels.keys()].at(-1)).toBe("2026-11-29");
    });

    it("writes English dates in English", () => {
        const labels = xAxisLabels(dates("2026-11-02", 7), "en-GB");

        expect([...labels.values()]).toEqual(["2 Nov"]);
    });
});

describe("dateLocale and fullDate", () => {
    it("uses Swedish unless the app is in English", () => {
        expect(dateLocale("sv")).toBe("sv-SE");
        expect(dateLocale("en")).toBe("en-GB");
    });

    it("writes the full date for the tooltip", () => {
        expect(fullDate("2026-11-15", "sv-SE")).toBe("15 november");
    });
});

describe("shortDate", () => {
    it("writes a mock exam's date like the chart, without a dot after the month", () => {
        expect(shortDate("2026-12-03T10:15:00", "sv-SE")).toBe("3 dec 2026");
        expect(shortDate("2026-12-03T10:15:00", "sv-SE", false)).toBe("3 dec");
    });
});
