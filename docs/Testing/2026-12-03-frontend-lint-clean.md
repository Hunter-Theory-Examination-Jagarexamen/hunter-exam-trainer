# Frontend lint: 0 errors, 0 warnings

- **Date:** 2026-12-03
- **Branch/commit:** fix/309-lint-clean
- **Related issues:** #309

## What we tested and why

That `npm run lint` in `frontend` reports no problems (it reported 4 errors and 2 warnings), with the code fixed rather than the rules turned off, and that the app behaves as before: the mobile menu, bookmarks in a mock exam, and opening a question from a link in the admin question bank.

## How

- Automated:
  - `npm run lint`: 0 problems; `npm run build` (`tsc -b && vite build`): clean.
  - Full frontend suite after the typed `apiClient` (used by every page): 392 tests passed. After the later steps, the affected tests: layout, `useExamBookmarks` and the exam page, and the admin pages (91 tests).
  - `useExamBookmarks.test.ts`: new test that bookmarks saved for an exam are loaded when the exam id arrives after the first render, and not overwritten with an empty set.
- Manual, at 390 px and on a computer:
  - [x] Mobile menu: tapping a menu link, the backdrop, or the browser's back button closes it.
  - [x] Mock exam: bookmarking questions marks them in the overview. A reload starts a new exam, so its bookmarks start empty (same as before).
  - [x] `/admin/questions?question=22` (a question in Klövvilt, not the first subject): the page opens in that subject, the question is highlighted and scrolled to just below the pinned admin tabs, and `?question` is removed from the address; switching subject afterwards stays on the chosen subject.

## Result

- Lint and build clean; all tests above passed.
- All manual checks behaved as described.

## Conclusion

The frontend lint run is clean, so a new lint problem now shows up on its own. Besides the lint fixes, a linked question in the admin question bank is now scrolled to below the pinned admin tabs instead of under them.
