# Test: Question mastery statistics, reworked (#193)

- **Date:** 2026-11-28 to 2026-11-30
- **Branch / commit:** fix/193-mastery-enhancement (aafbbd0)
- **Related issues:** #193 (first version merged in PR #251); follow-ups #271
  (answered-questions count on Hem/Statistik), #264 (Hem)

## What we tested and why

#193 shows question mastery (a question counts as mastered when the latest
counted answer to it is correct) per subject and over time, on Statistik and
in the admin's Learner Progress. The first version (PR #251) worked, but some
parts were left to finish:

- **Summary:** "Starkaste ämne" / "Behöver förbättras" could name a subject
  with no questions or one the student hadn't started, and "Inga
  övningsresultat ännu." could no longer show.
- **Unused or misleading fields:** `answeredQuestions` counted answers, not
  questions, and there was an unused service method and tooltip branch.
- **Busy chart:** up to about 90 points with large dots.
- **Dates and wording:** the chart used the browser's language for dates, and
  one heading ("Frågebemästring per ämne") was unusual Swedish.

The rework:

- **Backend:** the calculations moved into `static` methods
  (`toSubjectMastery`, `masteryPerDay`, `lastDayPerWeek`) that can be tested
  without a database or mocks. `answered` now counts distinct questions.
  Progress covers 1–12 whole calendar weeks (default 4). Up to 4 weeks there
  is one point per day, otherwise one per week, and every point has a
  `practised` flag.
- **API names:** the fields are renamed to `mastered`, `total`, `answered`
  and `percentage`; the frontend follows.
- **Frontend:**
  - The summary counts only started subjects with questions.
  - The chart shows a line with small beads on practice days, Swedish dates
    with the month named once, and about four labels per view. Its tooltip
    shows the full date and "X av Y frågor behärskade" and closes on a tap
    outside the chart on phones.
  - Subject names are shown in capitals on Statistik and Learner Progress.
  - New texts ("Din utveckling", "Behärskade frågor per ämne", "Dina
    framsteg.").

## How

1. **Backend, `StatisticsServiceTests`:** rewritten as 15 plain unit tests of
   the `static` methods on fixed dates (no Mockito, no `LocalDate.now()`):
   - right → wrong → right gives 1 → 0 → 1
   - repeated answers count once, and rounding
   - `answered` = distinct questions
   - an untouched subject, a subject without questions, and no answers
   - answers before the window set the first day but are not practice
   - days without answers keep the value
   - an empty bank gives no points
   - weekly points take their last day's value, are practised if any day
     was, and the unfinished week ends on today
2. **Backend, `QuestionMasteryStatisticsTests`** (real test database): split
   into 6 tests, including a new one where 12 weeks give 12 weekly points
   ending today. The other touched backend tests were only renamed.
3. **Frontend, new tests:**
   - `utils/subjectSummary.test.ts` (5)
   - `utils/chartDates.test.ts` (7): Mondays, the month once and again at a
     new month, every 2nd/3rd week, English dates, the tooltip date
   - `pages/Statistics/Statistics.test.tsx` (2): no started subject, and
     only one started subject
4. **Commands** on the finished branch: `.\mvnw.cmd test`, `npm run lint`,
   `npm run build`, `npx vitest run`.
5. **Manual check** in the running app (`npm run dev`, Firefox), on a
   computer and in the responsive view at 393 × 851 (Pixel 5):
   - **Statistik as a student with answers:**
     - the chart for 4, 8 and 12 weeks: beads, labels, no colliding labels
     - the tooltip on tap, closed again by a tap outside the chart
     - the subject cards in capitals
     - the summary naming Jakthundar / Klövvilt
   - **Statistik as a new student without answers:** "Inga svar än." instead
     of the chart, every subject at "0 av N frågor behärskade", and "Inga
     övningsresultat ännu." in the summary.
   - **Learner Progress:** one participant's detail page, subject names in
     capitals.

## Result

- **Backend:** 313 tests passed.
- **Frontend:** 50 files, 347 tests passed. `npm run build` succeeded.
- **Lint:** `npm run lint` reports 9 problems (6 errors, 3 warnings), all in
  code this branch doesn't change (`apiClient.ts`, `Layout.tsx`,
  `useExamBookmarks.ts`, `Exam.tsx`, and a line in
  `LearnerDetailPage.test.tsx` that is the same on `develop`).
- **Manual:** everything above behaved as described.

## Known limits

- **Current bank size:** historical points use the current bank size, because
  the database stores no question creation dates. Adding questions lowers old
  points. This is documented in the API specification.
- **"Besvarade frågor":** the card at the top of Hem and Statistik still
  counts answers, not questions. This is handled in #271.
