# Test: Mock exam numbers grouped in one card on Hem and Statistik (#264)

- **Date:** 2026-11-30
- **Branch / commit:** feature/264-home-tiles
- **Related issues:** #264 (step 1)

## What we tested and why

Three of the four summary cards (number of mock exams, average score, best score) were about mock exams, but the labels did not say so. They are now one card, "Övningsprov", with the rows Antal, Snitt and Bäst, and "Besvarade frågor" stands on its own. Hem and Statistik have separate components (`StatisticsCards`, `SummaryCards`), so both were changed and tested.

## How

1. Add `StatisticsCards.test.tsx` and `SummaryCards.test.tsx`. Each mocks `fetch` with 3 mock exams, 120 answered questions, average 72 and best 90, and checks the card "Övningsprov" (Antal 3, Snitt 72%, Bäst 90%) and the card "Besvarade frågor" (120). The old labels "Genomsnittspoäng" and "Bästa poäng" must be gone.
2. Run `npx vitest run StatisticsCards` and `npx vitest run SummaryCards` before the change. Both new tests must fail.
3. Group the three rows in one `Card` in each component and add the keys `mockExamCount`, `mockExamAverage` and `mockExamBest` to `dashboard` and `statistics` in `sv.json` and `en.json`. Remove the unused `cardAverageScore` and `cardBestScore` keys.
4. Run both tests again, then `npx vitest run`.

## Result

- Before the change: 2 of 2 failed in each new test file (no "Antal" in the card, "Genomsnittspoäng" still shown).
- After the change: 2 of 2 passed in each file.
- Full run (after merging develop with #193 and #243): 53 files, 355 tests passed.
- `git grep` finds no use of `cardAverageScore` or `cardBestScore` in `src`.
- Not yet tested in the running app. The rows inside the card have no styling yet (that is step 3 of #264).

## Conclusion

The tests describe the new grouping and the change satisfies them. Remaining for #264: the tile list and component (step 2), layout and CSS (step 3), and the decision about the quick-action buttons (step 4).



## Hem subtitle

**What and why:** Hem is the starting point of the app, so its subtitle now asks what the learner wants to practise instead of describing progress (Statistik is for progress). We tested that Hem shows "Vad vill du öva på i dag?" and not the old text.

**How:**
1. Add `Dashboard.test.tsx`: render `Dashboard` in a `MemoryRouter` with `fetch` mocked, and check the new subtitle.
2. Run `npx vitest run Dashboard` before the change. The new test must fail.
3. Change `dashboard.subtitle` in `sv.json` and `en.json`.
4. Run `npx vitest run Dashboard` again, then `npx vitest run`.

**Result:**
- Before the change: 1 failed (the page still showed "Följ dina inlärningsframsteg.").
- After the change: 2 files, 3 tests passed in the `Dashboard` run.
- Full run: 54 files, 356 tests passed.
- Not yet tested in the running app.

**Conclusion:** The test reproduces the old text and the change fixes it.

## Profil section colour

**What and why:** Wine red is reserved for errors and warnings, so `--color-section-profile` changed from wine (`#5e1a1a`) to leather (`#5a3e22`), as agreed in the group. `--color-danger-bg` stays wine.

**How:** One line changed in `variables.css`. No new test, because it is only a colour. `git grep` shows `5e1a1a` only on `--color-danger-bg` and `5a3e22` only on `--color-section-profile`.

**Result:** Full run: 54 files, 356 tests passed. Not yet looked at in the running app.

**Conclusion:** The colour is ready for the Profil tile.


## Hem tiles

**What and why:** Hem now has four tiles (Quiz, Övningsprov, Statistik, Profil) that lead to the main parts of the app. They are built from one list (route, text key, icon, section colour), so a new tile is one new line. The names and routes are the same as in the sidebar, so a page never has two names. We tested that each tile links to its page.

**How:**
1. Add `HomeTiles.test.tsx`: render `HomeTiles` in a `MemoryRouter` and check, for each tile, that a link with its name exists and has the right `href`.
2. Run `npx vitest run HomeTiles` before the component exists. It must fail.
3. Add `HomeTiles.tsx` and show it on Hem, above the cards.
4. Run `npx vitest run HomeTiles` again, then `npx vitest run`.

**Result:**
- Before the component: the test file could not load ("Failed to resolve import").
- After: 4 of 4 passed.
- Full run: 55 files, 360 tests passed.
- Not yet tested in the running app. The tiles have no styling yet (layout and tap targets are the next step of #264).

**Conclusion:** Each tile links to the right page. Remaining: layout and CSS, the decision about the quick-action buttons, and a manual test on a phone and a computer.

## Hem layout and the Övningsprov card rows

**What and why:** The tiles got a layout (two per row on a phone, four on a computer, 110 px high so tap targets are well over 44 px), and the rows in the Övningsprov card got a label on the left and the number on the right. The tile colours are read from the `--color-section-*` variables, so a colour change is one line in `variables.css`. These are CSS and markup changes only, with no new text and no new test.

**How:**
1. Run `npx vitest run`.
2. Run the backend and `npm run dev`, log in, and open Hem and Statistik.
3. Look at Hem on a computer and in the browser's device mode (iPhone 16, 393 px wide).
4. Tap each tile.

**Result:**
- Full run: 55 files, 360 tests passed. One run had a timeout in `SubjectIntegration` (5 s) while the computer was busy; it passed alone and on the next full run.
- Computer and phone (393 px): the four tiles show in petrol, navy, plum and leather, two per row on the phone. The statistics cards stay dark, so they do not look like tiles.
- Each tile opens its page.
- In the Övningsprov card the labels are on the left and the numbers on the right, on both Hem and Statistik.
- A new user with no results: Hem shows "Ingen aktivitet än" and the Övningsprov card shows zeros, with no errors.
- Not yet tested: a short phone (for example 375 x 667).

**Conclusion:** The layout works on a computer and a phone, also for a new user. Remaining: a check on a short phone. The quick-action buttons are left as they are.
