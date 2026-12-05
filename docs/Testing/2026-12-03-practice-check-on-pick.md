# Practice answer checked on the first pick

- **Date:** 2026-12-03
- **Branch/commit:** fix/303-check-on-pick
- **Related issues:** #303

## What we tested and why

That picking an option in a practice round (Quiz) checks the answer right away without the "Kontrollera svar" button, that the first pick is final and locks all options (also while the server is slow), that a failed check shows "Försök igen" and sends the same answer again, and that the mock exam (Övningsprov) is unchanged.

Extra, found during the manual test: on a phone, the pinned page header covered the "Det går inte att nå servern" banner when scrolling. While the banner shows, the header now scrolls with the page and the banner stays pinned on top.

## How

- Automated: updated the tests that pressed "Kontrollera svar" or looked for radio buttons (`PracticeQuestionCard`, `PracticeQuestions`, `RandomPractice`, `QuestionImages`). New tests: all options are locked while an answer is being checked; a second tap on another option sends nothing; "Försök igen" after a failed check sends the same letter. `npx vitest run` for all tests, and `npm run build`.
- Manual: practice rounds (by subject and random) on a computer and in the browser device mode at 390 px. Picking with the keyboard (Tab to an option, Enter). One round with the backend stopped: pick an option, see the error, start the backend, press "Försök igen". On the phone size, scroll a practice page while the server banner shows (both "Servern startar" and "Det går inte att nå servern").

## Result

- All 389 tests passed. The build succeeded.
- Picking an option shows right/wrong at once; the other options can't be picked. The next question starts with all options open.
- With the keyboard, Tab moved to an option and Enter checked it; focus moved to the "Rätt!" feedback.
- With the backend stopped, the picked option stayed marked and locked, the error showed with "Försök igen", and "Nästa" stayed available. After the backend started, "Försök igen" showed "Rätt!" for the same pick.
- On the phone size, the header scrolls away under the server banner while it shows, and is pinned again once the banner is gone.

## Conclusion

A practice answer is checked on the first pick, once, with a working retry. Not tested: a real phone. Needs testing on a phone after the merge (picking an option by tapping, and scrolling with the server banner showing).
