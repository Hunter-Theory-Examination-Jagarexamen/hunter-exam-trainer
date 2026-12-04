/** Which part of the day Hem's greeting is for. */
export type DayPart = "morning" | "afternoon" | "evening";

/**
 * Morning 05–09, afternoon 10–17, evening 18–04 (by the learner's own clock).
 * Night counts as evening: "God natt" sounds like going to bed.
 */
export const dayPart = (hour: number): DayPart => {
    if (hour >= 5 && hour < 10) {
        return "morning";
    }
    if (hour >= 10 && hour < 18) {
        return "afternoon";
    }
    return "evening";
};

/** The first word of a full name ("Hans Malm" → "Hans"); empty for a blank name. */
export const firstName = (fullName: string): string => fullName.trim().split(/\s+/)[0] ?? "";
