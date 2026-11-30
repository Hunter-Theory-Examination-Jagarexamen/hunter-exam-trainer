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
