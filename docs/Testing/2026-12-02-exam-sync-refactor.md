# Test: Mock exam answer sync refactor #269

- **Date:** 2026-12-02
- **Branch / commit:** `feature/269-mock-exam-answer-refactor`

## Decisions
- **Unsaved answers at 0:00 (grace timeout):** We decided to send `/abandon` if the 2-minute grace period expires and answers are still pending. This matches the #187 rule: the exam ends without a result, but any answers saved before the deadline are counted in the student's statistics. The student is redirected to `/result` with a message saying the exam ended.
- **UI "flashing":** The UI now only shows "unsaved" (or "blocked") if a save actually fails or is waiting to retry. During a normal (fast) save, the optimistic answer is shown silently without the "unsaved" warning flashing.
- **Refused answers (4xx):** If the server permanently rejects an answer (e.g., the exam is already closed), it is moved out of the pending queue and marked as "blocked". It no longer prevents hand-in. The student sees a warning in the bottom bar and an exclamation mark in the overview grid.

## Architecture
The complex sync logic (8 refs, retry timer, online listener, versioning) has been extracted from `pages/Exam/Exam.tsx` into a new custom hook `hooks/useExamAnswerSync.ts`. The page component now only consumes `answers`, `statuses`, `recordAnswer`, and `waitForAllSaved`.

## Frontend Tests
- `Exam.test.tsx` 32/32 pass.
    - New: `does NOT block hand-in if the server refuses the answer (4xx)`
    - New: `goes through with hand-in at 0:00 once pending answers are saved`

## Manual Verification
- [ ] Answer offline, hand in → errors shown, but exam submits once network returns.
- [ ] Answer offline, let time run out → retries for 2 mins, then abandons.
- [ ] Normal answering → no "unsaved" flashing in the UI.
