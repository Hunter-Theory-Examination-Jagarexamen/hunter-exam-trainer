# Test: Active session refresh, refresh age

- **Date:** 2026-12-01
- **Branch / commit:** `fix/275-active-session-refresh`
- **Related issues:** #210, #268, #275

## What we tested and why

A student who makes requests should stay logged in, and a student who makes
no request for about 1 hour should be logged out. Before this fix a token was
only refreshed in the last 5 minutes of its 60-minute life, so an active
student could be logged out after only 5 minutes without a request.

The refresh age is now 1/60 of the token lifetime (1 minute for a 1-hour
token). Each request on a token older than that returns a new token valid for
a full lifetime from that request. The token check accepts a token up to
60 seconds after its expiry (Spring's default clock skew), so a student is
logged out 60 to 61 minutes after their last request.

## How

### Backend tests

1. `JwtServiceRefreshTests` uses `JwtService(Clock)` with a fixed clock, so
   token ages are exact:
    - a token 30 s old is **not** refreshed,
    - a token 59 min old (near the end of its life) is refreshed, and the new
      token is issued at the request time and expires 60 minutes later, for
      the same user and role,
    - a token 10 min old (well before the end of its life): the same,
    - a token without `iat` is not refreshed.
2. `ActiveSessionRefreshIntegrationTest` (unchanged): a token issued 56
   minutes ago gets a fresh `X-Refreshed-Token` through the real filter chain.

### Frontend tests

3. `apiClient.test.ts` (unchanged, from #210): a token from
   `X-Refreshed-Token` is stored, and the old one is kept when no header comes
   back.

### Manual test (local, Firefox)

4. Set `TOKEN_LIFETIME_MILLIS` to 60 seconds in `JwtService` (refresh age
   1 second, the same rule as in production), restarted the backend and
   logged in as a demo student.
5. A small script in the browser console printed the time whenever the token
   in `localStorage` was replaced or removed.
6. **A. Active session:** answered practice questions with gaps of 3 to 46 s
   for about 3 minutes.
7. **B. Gap close to the lifetime:** answered, waited 57 s, answered again.
8. **C. Inactive:** answered, waited 2 min 10 s (stopwatch), answered again.
9. Reverted `TOKEN_LIFETIME_MILLIS` to 1 hour.

### Automated run

```bash
./mvnw test -Dtest="JwtService*,ActiveSessionRefreshIntegrationTest"
./mvnw test
npx vitest run src/__tests__/api/apiClient.test.ts
```

## Result

- **Backend, security tests:** 7 tests, 0 failures.
- **Backend, all tests:** 314 tests, 0 failures.
- **Frontend, `apiClient.test.ts`:** 1 test file, 15 tests passed.
- **A:** the token was replaced on every answer from 10:40:11 to 10:43:14
  (three token lifetimes); stayed logged in.
- **B:** 10:44:11 → 10:45:08 (57 s); the token was replaced and the student
  stayed logged in.
- **C:** a gap of 74 s (10:45:57 → 10:47:11) still worked: the token was
  replaced, because of the 60-second clock skew. After 2 min 10 s the next
  answer got `401 Unauthorized` and the app went to `/login?expired=1`
  ("Din session har gått ut").
- **Deployed app:** not tested. The deployment doesn't follow the
  organisation repo's `main` yet, so this fix can't be checked there until it
  does.
