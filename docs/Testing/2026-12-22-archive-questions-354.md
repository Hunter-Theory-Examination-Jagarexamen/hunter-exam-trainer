# Archiving and restoring questions

- **Date:** 2026-12-22
- **Branch/commit:** feature/354-archive-questions
- **Related issues:** #354

## What we tested and why

- Admins can archive a question and restore it. Archived questions are left out
  of new practice rounds, new mock exams, question counts and mastery, while
  rounds already started and earlier results keep working.
- A question that has been used in a round can't be deleted; the message points
  to archiving. An unused question can still be deleted.
- The question bank can be filtered on active and archived questions, lists the
  newest first, and warns while a mock exam has too few questions.
- Subjects without active questions are hidden from participants, and subjects
  keep a fixed order.
- A practice round by subject has at most 20 questions. Practice (random and
  weak areas) and the mock exam pick question ids first and then load only the
  picked questions.

## How

Automated:

- [x] Backend, full suite: `cd backend && ./mvnw test` (355 tests)
- [x] Frontend, full suite: `cd frontend && npx vitest run` (441 tests)
- [x] `npx tsc -b`, `npm run lint` and `npm run build`

Manual, in the browser:

- [x] An archived question is marked in the question bank and in the feedback
  report about it, on desktop and in the phone preview.
- [x] An archived question doesn't appear in a new practice round for its
  subject, and the subject shows one question less to participants.
- [x] After restoring the question, the subject shows the full number of
  questions to participants again, and the question appears in a practice round.
- [x] A question archived during a practice round can still be answered; the
  round can be finished and shows its result.
- [x] Questions answered wrong and then archived don't appear in weak areas
  practice.
- [x] Archiving every question in a subject hides the subject from practice and
  changes the mastery shown on the Statistics page.
- [x] Deleting a used question shows "Frågan kan inte tas bort eftersom den har
  använts i en övning eller ett övningsprov. Arkivera den i stället."
- [x] A new question can be deleted right after it was created.
- [x] An edited subject keeps its place, in the admin list and on the practice
  page.
- [x] With `EXAM_TOTAL_QUESTIONS=101` and 89 questions available, the question
  bank shows the warning that participants can't start a mock exam.
- [x] The filter buttons stay on one row down to a width of 320 px.

Covered by automated tests only: the limit of 20 questions per round (no subject
has that many questions yet), and that a mock exam never picks an archived
question.

## Result

All checked items behaved as described. The full frontend run first failed on
one older test that depended on the order of the page's requests; the test was
changed to answer by address.

## Conclusion

Archiving takes a question out of use without losing it or changing earlier
results, and replaces deleting for questions that have been used.
