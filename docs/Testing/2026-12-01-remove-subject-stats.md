# Test: Remove SubjectStats, count answered questions from attempt_questions

- **Date:** 2026-12-01
- **Branch / commit:** `refactor/271-remove-subject-stats`
- **Related issues:** #271

## What we tested and why

Every answer used to be stored twice: as a row in `attempt_questions` and as
+1 in the per-subject totals in `subject_stats`. Two numbers still came from
`subject_stats`: "Besvarade frågor" on Hem and Statistik, and "last activity"
in Learner Progress. "Besvarade frågor" summed answers, so a question answered
three times counted 3.

Now both numbers come from `attempt_questions` through the same rule for
which answers count as the other statistics, and `SubjectStats` is removed.
"Besvarade frågor" is now the number of different questions answered, which
matches its label. The mock exam answer window (60 + 2 minutes) is written in
one place.

## How

### Backend tests

1. `AttemptQuestionRepositoryTests` (real H2 database):
    - each question counts once: 5 counted answers on 3 questions give 3; an
      open mock exam's answers don't count; a new student gives 0,
    - last counted answer per student: an answer 90 minutes after an exam's
      start and an answer in an open exam are left out; a student without
      answers gets no row,
    - practice on questions 1–2, then a scored mock exam on 1–3: 3 questions
      answered, and last activity is the exam's answer time.
2. `DashboardServiceTests` and `AdminServiceTests` read the new queries;
   hidden sharing categories are still not queried.
3. Tests that only checked the `SubjectStats` rows or the start retries that
   guarded them were removed; the exam tests now check that an exam is closed
   exactly once.

### Manual test (local, new student)

4. Hem and Statistik: practised Introduktion (7 questions), then Jaktetik
   (7 questions), then Introduktion again.
5. Mock exam: answered 3 questions (2 Jaktetik questions answered before,
   1 new) and submitted.
6. Learner Progress (admin), with both sharing categories on.
7. Deleted the student as admin.

### Automated run

```bash
./mvnw test -Dtest="AttemptQuestionRepositoryTests,ExamServiceTests,StatisticsService*"
./mvnw test -Dtest="AttemptQuestionRepositoryTests,DashboardServiceTests,AdminServiceTests"
./mvnw test
```

## Result

- **Backend, targeted runs:** 66 tests and 32 tests, 0 failures.
- **Backend, all tests:** 305 tests, 0 failures (12 tests that only checked
  `SubjectStats` were removed).
- **Step 4:** "Besvarade frågor" was 7 after Introduktion, 14 after Jaktetik,
  and stayed 14 after Introduktion again.
- **Step 5:** 14 → 15; the Övningsprov card showed 1 exam, 4 %.
- **Step 6:** "Senaste aktivitet: 2026-12-01" (the page shows only the date;
  the exact time is covered by the repository tests).
- **Step 7:** the account was deleted ("konto har tagits bort") without an
  error, after `subject_stats` had been dropped from the local database.

## Database

The `subject_stats` table is no longer used, but Hibernate doesn't drop it,
and its rows would block deleting a student. Every existing database needs:

```sql
DROP TABLE IF EXISTS subject_stats;
```
