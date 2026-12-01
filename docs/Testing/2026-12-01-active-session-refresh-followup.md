# Test: Active session refresh follow-up

- **Date:** 2026-12-01
- **Branch / commit:** `feature/268-active-session-refresh-fixes`
- **Related issues:** #210, #268

## What we tested and why

The initial implementation of the sliding session (#210) had a few issues found in testing:
1. The browser couldn't read the `X-Refreshed-Token` header because CORS was blocking it.
2. The inactivity threshold was actually 30–60 minutes, not exactly 1 hour.
3. The filter was registered twice (once globally, once in the security chain).
4. The previous integration test for "active session" didn't actually use an old token.

We need to prove that a token past the refresh age correctly triggers a new one, the CORS configuration exposes it, and the threshold is exactly 1 hour.

## How

### Backend tests

1. Updated `ActiveSessionRefreshIntegrationTest` to use a real "old" token. It manually builds a token issued 40 minutes ago and asserts that hitting an endpoint returns a fresh `X-Refreshed-Token` in the response headers.
2. Updated `JwtService` to refresh 5 minutes before the token expires (at 55 minutes), ensuring that an inactive user is logged out at exactly 60 minutes, not 30–60 minutes.
3. Added `FilterRegistrationBean` in `SecurityConfig` to disable the global registration of `TokenRefreshFilter` (it now only runs in the security chain).

### Frontend tests

4. Added 2 tests to `apiClient.test.ts` (from #210) to verify it correctly reads the header and updates `localStorage`.

### Manual test

5. Set `TOKEN_LIFETIME_MILLIS` to 60 seconds in `JwtService`.
6. Logged in and made requests every 15 seconds: the `X-Refreshed-Token` header appeared in the Network tab, `localStorage` updated, and the session stayed alive past 1 minute.
7. Idled for 70 seconds: the next request returned 401, the token was removed, and the user was redirected to `/login?expired=1`.
8. Reverted `TOKEN_LIFETIME_MILLIS` to 1 hour.

### Automated run

```bash
./mvnw test -Dtest="ActiveSessionRefreshIntegrationTest,JwtServiceRefreshTests"
npx vitest run src/__tests__/api/apiClient.test.ts
