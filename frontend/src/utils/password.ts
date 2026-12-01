// The app's password rule, the same as the backend's: at least 8 characters
// and at most 72 bytes in UTF-8 (BCrypt ignores everything after 72 bytes).
// Checked here only to show the error before sending; the backend checks it too.

export const PASSWORD_MIN_CHARACTERS = 8;
export const PASSWORD_MAX_UTF8_BYTES = 72;

export function isValidPassword(password: string): boolean {
    return password.trim() !== ""
        && password.length >= PASSWORD_MIN_CHARACTERS
        && new TextEncoder().encode(password).length <= PASSWORD_MAX_UTF8_BYTES;
}
