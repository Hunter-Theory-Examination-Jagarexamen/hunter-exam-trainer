# Shared summary cards on Statistik

- **Date:** 2026-12-03
- **Branch/commit:** feature/289-shared-summary-cards
- **Related issues:** #289 (builds on #264, #271, #288, #277)

## What we tested and why

That Statistik shows the summary cards (Övningsprov, Besvarade frågor) from the shared component in `components/summary/`, that "Besvarade frågor" uses the same label/number row as Övningsprov, and that nothing broke when the duplicate component, its test and 8 unused text keys were removed.

## How

- Automated: new test in `SummaryCards.test.tsx` for the "Besvarade frågor" row (written first, seen failing, then passing). `npx vitest run` for all tests, and `npm run build`.
- Manual: Statistik in the browser device mode on iPhone 16 (393 px), iPhone SE (375x667) and a computer, as a user with results.

## Result

- All 362 tests passed (the old duplicate's 2 tests were removed). `QuestionBank` and `SubjectIntegration` timed out once under load and passed when run alone.
- The build succeeded.
- Statistik shows the cards in the page colour, with brass labels and numbers on the right, on all three sizes.

## Conclusion

Statistik uses one shared component with one set of text keys. Not tested: Statistik as a new user without results.
