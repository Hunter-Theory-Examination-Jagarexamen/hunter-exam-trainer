import {describe, expect, it} from "vitest";
import {dayPart, firstName} from "../../utils/greeting";

describe("dayPart", () => {
    it.each([
        [4, "evening"], [5, "morning"], [9, "morning"],
        [10, "afternoon"], [17, "afternoon"], [18, "evening"], [23, "evening"],
    ])("hour %i is %s", (hour, expected) => {
        expect(dayPart(hour)).toBe(expected);
    });
});

describe("firstName", () => {
    it("takes the first word of the full name", () => {
        expect(firstName("  Hans Malm ")).toBe("Hans");
    });
});
