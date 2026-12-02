// The app's password rule, the same as the backend's: at least 8 characters
// and at most 72 bytes in UTF-8 (BCrypt ignores everything after 72 bytes).
// Checked here only to show the error before sending; the backend checks it too.

export const PASSWORD_MIN_CHARACTERS = 8;
export const PASSWORD_MAX_UTF8_BYTES = 72;

export type PasswordProblem = "TOO_SHORT" | "TOO_LONG";

// Translation key for each problem, in sv.json / en.json.
export const PASSWORD_ERROR_KEYS: Record<PasswordProblem, string> = {
    TOO_SHORT: "errors.PASSWORD_TOO_SHORT",
    TOO_LONG: "errors.PASSWORD_TOO_LONG",
};

// Returns what is wrong with the password, or null if it follows the rule.
// A password of only spaces counts as too short.
export function passwordProblem(password: string): PasswordProblem | null {
    if (password.trim() === "" || password.length < PASSWORD_MIN_CHARACTERS) {
        return "TOO_SHORT";
    }
    if (new TextEncoder().encode(password).length > PASSWORD_MAX_UTF8_BYTES) {
        return "TOO_LONG";
    }
    return null;
}
