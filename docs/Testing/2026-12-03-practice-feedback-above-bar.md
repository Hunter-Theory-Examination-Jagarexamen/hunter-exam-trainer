# Quiz: the answer feedback ends above the bottom bar

- **Date:** 2026-12-03
- **Branch/commit:** fix/practice-feedback-above-bar
- **Related issues:** #305

## What we tested and why

Since an answer in a Quiz round is checked as soon as an option is picked, the feedback line ("Fel. Rätt svar är: …" / "Rätt!") and "Rapportera fel i frågan" appear under the options and could end under the pinned "Föregående / Nästa" bar. After an answer is checked, the page should scroll just far enough for them to end above the bar, not move when they already fit, and never scroll the question's top out of view. Övningsprov has no feedback and is unchanged.

## How

- Automated (`useQuestionScroll.test.ts`): checking an answer scrolls the card 8 px above the bar when it would end under it; doesn't scroll when it already fits; stops at the question's top when the card is taller than the space. The existing first-question tests still pass. Quiz page and practice component tests pass (41 tests in 4 files).
- Manual, a Quiz round: the first question on a computer and at 390 × 851, and question 3 at 390 × 851, both with a long correct answer that wraps onto two lines.

## Result

- All automated tests passed.
- In every case the feedback line and "Rapportera fel i frågan" ended just above the bottom bar after picking an option, and the question text stayed in view. On the computer the card already fitted and the page didn't move.

## Conclusion

The feedback of a checked answer is visible without scrolling, on the first question and later ones, on a phone and a computer.
