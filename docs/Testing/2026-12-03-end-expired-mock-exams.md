# Mock exams that are never ended are ended by the backend

- **Date:** 2026-12-03
- **Branch/commit:** fix/248-end-expired-exams
- **Related issues:** #248

## What we tested and why

That a mock exam nobody ends (tab closed, connection lost, no new exam started) is ended without a result once its deadline (start + 60 minutes + 2 minutes grace) has passed: once when the backend starts, and then every 5 minutes. Its answers within the time limit then count in the statistics, once. Exams still within their time and practice rounds must not be touched, and an exam the student ends at the same moment must not count twice.

## How

- Automated:
  - `AttemptRepositoryTests`: the query for expired exams returns open mock exams started before the cutoff, for every student, and leaves out exams within their time, ended exams and practice rounds.
  - `ExamServiceTests`: the cleanup ends every found exam without a score, uses a cutoff of 62 minutes before now, and doesn't count an exam the student ended at the same moment.
  - `ExpiredExamCleanupPersistenceTests` (real H2 database): an exam started 70 minutes ago is ended once (a second run ends nothing), its three answers within the window count once and an answer after the window doesn't; an exam started 30 minutes ago and an old practice round stay open.
  - The scheduled job is turned off in the test profile, so it never ends exams in the middle of a test.
- Manual: started a mock exam as a student, answered 13 questions and closed the tab (Statistik showed 0 answered questions before). In the local database, moved the answer times to 60 minutes ago and the exam's start to 70 minutes ago, then restarted the backend.

## Result

- All automated tests above passed.
- The startup log showed `Ended 1 mock exams past their deadline`.
- Statistik: "Besvarade frågor" went from 0 to 13, the progress chart got a new point for the correct answers, and "Övningsprov" stayed at 0 (no result).

## Conclusion

A mock exam that is never ended no longer loses its answers: the backend ends it at the next startup or within 5 minutes. Not tested: the 5-minute run in the running app (only the run at startup was tested manually; the schedule itself is Spring's), and the deployed backend (check its log for the line above after the next deploy).

The issue's point about a subject's "last answered" time is already covered: since the statistics are calculated from the stored answers, "last activity" is the newest counted answer and can't move backwards.
