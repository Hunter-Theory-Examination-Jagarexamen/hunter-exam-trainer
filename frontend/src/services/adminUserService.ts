import apiClient from "../api/apiClient";
import type { UserProgress, UserSummary, PasswordResetLink } from "../types/userProgress";

// Admin pages for users and their progress (see the API spec, /api/admin/users).
const endpoint = "/api/admin/users";

// Every user as a light list (no email or results).
export const getUsers = (): Promise<UserSummary[]> => apiClient(endpoint);

// One user's progress, for the detail view.
export const getUserProgress = (userId: number): Promise<UserProgress> =>
    apiClient(`${endpoint}/${userId}`);

/**
 * Permanently deletes a participant account (GDPR right to erasure).
 * Admin-only. Rejects with 403 if the target is an admin; the frontend
 * should also hide the button in that case.
 */
export const deleteParticipant = (userId: number, password: string): Promise<void> =>
    apiClient(`${endpoint}/${userId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
    });

/**
 * Promotes a participant to administrator ("ADMIN") or demotes an administrator
 * to participant ("PARTICIPANT"). Admin-only; the backend rejects self-demotion,
 * demoting the last administrator and unknown ids (409/404), so those errors
 * come back as failed promises with the backend's message.
 */
export const updateUserRole = (
    userId: number,
    role: UserSummary["role"],
    password?: string
): Promise<UserSummary> =>
    apiClient(`${endpoint}/${userId}/role`, {
        method: "PUT",
        // JSON.stringify leaves out an undefined password.
        body: JSON.stringify({ role, password }),
    });

/**
 * Creates a one-time password reset link for a user whose reset email did not
 * arrive. Admin-only. The link replaces any earlier link the user has.
 */
export const createPasswordResetLink = (userId: number): Promise<PasswordResetLink> =>
    apiClient(`${endpoint}/${userId}/password-reset-link`, { method: "POST" });
