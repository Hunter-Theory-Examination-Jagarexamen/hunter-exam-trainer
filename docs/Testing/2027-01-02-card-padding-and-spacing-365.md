# The same card padding and spacing on every page

- **Date:** 2027-01-02
- **Branch/commit:** fix/365-card-padding-and-spacing
- **Related issues:** #365

## What we tested and why

- All cards that hold a section of a page share one class, and the padding, the
  space between sections and the space at the page edge are set in one place. On
  phones they are smaller than before, so the content gets more room.
- The buttons in cards fill the width on phones. A page's main button outside a
  card is wide and centred.
- Two other changes were made along the way: a participant's page in the admin
  panel shows the mock exams and the subjects like Statistik does, and every new
  page starts at the top.

## How

Automated:

- [x] Frontend, full suite: `cd frontend && npx vitest run` (461 tests)
- [x] `npx tsc -b`, `npx eslint .` and `npm run build`

New test: a new page starts at the top. The tests for a participant's page look
for the new texts in the mock exam card. The rest is styling, which the tests
don't cover.

The backend is unchanged, so its tests were not run.

Measured in a browser with made-up data, 14 pages at seven widths from
320 to 1920 px:

- [x] No page scrolls sideways, and nothing sticks out of its column.
- [x] At 320 px, the content of the cards is 270 px wide (238 px before on a
  user's page).
- [x] On phones, the cards and the pop-ups are 8 px from the edge of the screen,
  and titles and texts outside a card 16 px.

Manual, in the browser, on a phone width (320 or 390 px) and on a computer:

- [x] Profil: all cards, with the password form open and closed.
- [x] A user's page: the texts in all cards start at the same distance from the
  edge. Also a participant who shares only some results, or nothing.
- [x] A user's page: the buttons for a created reset link.
- [x] Användare, Feedback, Frågor and Ämnen: the cards, the forms, a handled and an
  unhandled report, and the question bank opened from a report.
- [x] A question with a 16:9 image, on its card and in a feedback report.
- [x] Hem and Statistik: the cards line up with each other.
- [x] Quiz: the mode cards, the subject list, a round with right and wrong
  answers, and the result after quitting.
- [x] Övningsprov: the start page, a running exam with the overview on a phone,
  the result page with bookmarked questions, and the page for an ended exam.
- [x] Three buttons on a question share one row at 320 px.
- [x] From far down on Statistik, the other pages open at the top.
- [x] Every page once more at 320 px, 390 px and on a computer, as a participant
  and as an admin.

The English texts were only measured (the app has no language switch): at 320 px,
everything stays inside its card, and two long button texts break into two lines.

## Result

All checked items behaved as described.

Found and not fixed here:

- "Starta Quiz" in the subject list still breaks into two lines at 320 px when the
  subject has 10 questions or more (#361).
- On a computer, the card with the result of a Quiz round is much wider than its
  content.
- On a computer, the buttons are to the left on some pages and to the right on
  others.
- The best mock exam result on a participant's page has no mark for passed or not
  passed, because the backend doesn't send it.
- The browser's back button to a page that loads data, such as Statistik, lands
  near the top of the page.

## Conclusion

Cards and sections look the same on every page, with more room for the content on
phones. A new card or page gets this from the shared classes (CONTRIBUTING.md,
"Cards and spacing").
