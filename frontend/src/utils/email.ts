// A simple email check, run before sending a form: something@something.something
// with no spaces. The backend checks the address too; this only lets the form
// show the app's own error instead of the browser's.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
    return EMAIL_PATTERN.test(email);
}
