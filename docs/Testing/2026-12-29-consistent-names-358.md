# Consistent names and removed unused code

- **Date:** 2026-12-29
- **Branch/commit:** fix/358-naming-cleanup
- **Related issues:** #358

## What we tested and why

- The code now says "user" for anyone with an account and "participant" only for
  the role, page components end in "Page", and endpoints and shared CSS classes
  are named after what they are. The app must look and work as before.
- The role is stored as `PARTICIPANT`, so it was tested on an empty database.
- Page addresses changed for the admin's user pages (`/admin/users`) and Hem
  (`/home`), so every link and redirect to them must follow.
- Two endpoints moved to `/api/statistics/summary` and
  `/api/statistics/recent-exams`, and the admin's list of users to
  `/api/admin/users`. The pages that use them must still load.
- Unused code was removed: three numbers in the admin stats, and the copy of the
  mock exam bookmarks in localStorage.

## How

Automated:

- [x] Backend, full suite on the finished branch: `cd backend && ./mvnw test`
  (360 tests). One test failed because it was run just after midnight: it
  expected an answer given an hour ago to be from today
  (`ExamUnscoredStatisticsTests`). The test now uses the answer's own date, and
  its class passed when run again at 00:26.
- [x] Frontend, full suite: `cd frontend && npx vitest run` (446 tests)
- [x] `npx tsc -b`, `npm run lint` and `npm run build`

Manual, in the browser, with PostgreSQL and an empty database:

- [x] A new account gets the role `PARTICIPANT`, and its Profil shows "Resultat
  som delas".
- [x] An admin can make a participant an administrator and back.
- [x] Deltagare opens at `/admin/users`, a participant's page opens from the
  list, and the link leads back.
- [x] Deleting a participant returns to the list with a message.
- [x] Logging in leads to `/home`. `/dashboard` shows the "not found" page with a
  button to Hem.
- [x] All pages open from the menu. Mock exams and practice rounds can be done.
- [x] Statistik shows the mock exam card and the latest exams. Hem shows the
  recommendations.
- [x] Ämnen and Frågor: the lists and the edit forms look as before, also in the
  phone preview.

Not tested: the deployed app. The frontend and backend must be deployed
together, on an empty database.

## Result

All checked items behaved as described.

## Conclusion

The app works as before with the new names, on a database created by this
version. A database from an earlier version has to be reset, because its users
still have the old role name.
