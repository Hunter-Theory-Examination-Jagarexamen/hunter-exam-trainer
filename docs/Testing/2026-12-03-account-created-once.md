# Account created message shown only once

- **Date:** 2026-12-03
- **Branch/commit:** fix/296-account-created-once (64c9b53)
- **Related issues:** #296 (builds on #159)

## What we tested and why

That the "Konto skapat!" message on the login page is shown once, directly after registering, and not again after a refresh or when opening `/login` directly. Before, the router state stayed in the browser history, so the message came back.

## How

- Automated: new test in `LoginForm.test.tsx` that checks the router state is cleared after the message is shown (written first, seen failing, then passing). `npx vitest run LoginForm` and `npx vitest run` for all tests.
- Manual: registered a new account, checked that the message shows, refreshed the page, then opened `/login` directly. On a computer, and in browser device mode on iPhone 16 and iPhone SE.

## Result

- All 13 LoginForm tests passed.
- All tests passed. `SubjectIntegration` timed out once under load and passed when run alone.
- On a computer the message showed after registering, was gone after refresh, and did not show on `/login` opened directly.
- On iPhone 16 and iPhone SE the message was gone after refresh.

## Conclusion

The message is shown once after registering. Not tested: the browser back button.
