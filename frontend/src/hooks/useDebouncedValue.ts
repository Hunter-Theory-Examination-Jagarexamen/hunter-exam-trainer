import {useEffect, useState} from "react";

/**
 * Follows a value, but only once it has stopped changing for a moment, e.g. a
 * search text: the search then runs when the user pauses, not on every key.
 *
 * @param value   the value that changes often
 * @param delayMs how long it must stay the same, in milliseconds
 * @returns the latest value that stayed the same that long
 */
export const useDebouncedValue = <T>(value: T, delayMs: number): T => {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delayMs);
        // Runs when the value changes again before the time is up: start over.
        return () => clearTimeout(timer);
    }, [value, delayMs]);

    return debounced;
};
