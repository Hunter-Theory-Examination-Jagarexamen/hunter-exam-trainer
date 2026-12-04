# Statistik page: from overview to details

- **Date:** 2026-12-03
- **Branch/commit:** redesign/307-statistik-page-order
- **Related issues:** #307

## What we tested and why

That the Statistik page reads from overview to details on a phone and on a computer: two cards at the top, "Kunskap" (share of the whole question bank mastered, strongest subject, needs improvement) and "Övningsprov" (number, average, best, latest result), then the development chart, the latest mock exam results and the subjects. A learner without a mock exam must not see "0%" as if it were a result, and nothing may look tappable unless it is. The dashboard API no longer sends `questionsAnswered`, which nothing uses any more.

## How

- Automated:
  - `Statistics.test.tsx`: the Kunskap card comes before the chart; the summary says "no results yet" with no subject started, and names only a strongest subject with one subject started.
  - `SummaryCards.test.tsx`: the Kunskap card shows the share of the whole bank mastered (2 of 9 questions: 22%) and the strongest and weakest subject; the Övningsprov card shows number, average and best; without a mock exam it says "Inga övningsprov ännu." and shows no "0%"; the latest result shows score, date and correct answers.
  - `ProgressBar.test.tsx`: a subject card is not a button.
  - `chartDates.test.ts`: a mock exam's date is written like the chart's dates ("3 dec 2026", "3 dec").
  - `DashboardServiceTests`, `AttemptQuestionRepositoryTests`: pass without `questionsAnswered` and its query.
  - Full suites: frontend 392 tests (60 files), backend 312 tests.
- Manual, at 390 px (phone) and on a computer:
  - [x] Learner with results: the two cards side by side on a computer, stacked on a phone; the numbers match the subject list and the latest results list.
  - [x] New learner: 0% mastered questions (a true value: none of the bank mastered yet), "Inga övningsresultat ännu." in Kunskap, "Inga övningsprov ännu." in Övningsprov, no "0%" for average or best.
  - [x] Chart, week picker (above the chart's right edge), latest results and subject grid line up at the same width on a computer.
  - [x] Only the week picker and the chart (a tap shows the day's details, as its description says) react to a tap; the subject cards are plain result cards (they no longer start a practice round).

## Result

- All automated tests above and both full suites passed.
- Learner with results (390 px and computer): Kunskap 28% (same as the chart's last point), strongest and weakest subject; Övningsprov 23 exams, average, best, and the latest result (0%, 3 dec, 0 of 70 correct), which matches the top row of "Senaste provresultat".
- New learner: as described above; the chart says "Inga svar än." and the latest results "Inga senaste resultat ännu.".
- On a computer the cards, the week picker, the chart and the subject grid end at the same right edge; the latest results list is narrower, like the other short lists.
- Hovering over every card and row: only the week picker and the chart react.

## Conclusion

The Statistik page now goes from overview (Kunskap and Övningsprov) to details (chart, latest mock exam results, subjects), shows no "0%" for mock exam figures before the first exam, and reads the same on a phone and a computer. Not tested: the deployed app (check after the next deploy).
