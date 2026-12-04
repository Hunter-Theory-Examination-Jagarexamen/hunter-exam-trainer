# Test: Mock exam hand-in with unsaved answers

- **Date:** 2026-12-02
- **Branch / commit:** `feature/269-exam-sync-refactor`
- **Related issues:** #224, #269

## What we tested and why

A mock exam keeps answers the server hasn't saved yet and sends them when it
can be reached again. Three things went wrong around that: an answer the
server refused (4xx) blocked every hand-in, the automatic hand-in at 0:00 gave
up if answers were still unsaved, and "not saved" flashed on every normal
save. The answer saving now lives in its own hook, `useExamAnswerSync`.

## Decisions

- **Refused answers:** a refused answer leaves the queue and is marked as
  "could not be saved" (text under the question, red outline in the
  overview, a count in the bottom bar). The other answers keep saving, and
  hand-in is no longer blocked. The server scores only saved answers, so a
  refused answer counts as unanswered.
- **Time runs out with unsaved answers:** the page waits up to 90 seconds,
  showing "Tiden är slut. Provet lämnas in så snart dina svar har sparats.",
  and hands in as soon as the answers are saved. After 90 seconds it hands in
  anyway; answers still unsaved count as unanswered. 90 seconds is shorter
  than the server's 2-minute grace after the time limit, so the hand-in still
  arrives in time. If the server can't be reached at all, the hand-in fails
  with a message saying answers are unsaved, and the student can try again.
- **"Not saved" is shown only after a failed save,** not while a save is on
  its way.

## Automated tests

`frontend/src/__tests__/pages/Exam/Exam.test.tsx`: 36 pass. New:

- shows nothing about saving while a normal save is on its way
- does NOT block hand-in if the server refuses the answer (4xx)
- keeps saving the other answers after one is refused
- hands in at 0:00 as soon as the unsaved answers are saved
- hands in anyway when the answers still can't be saved after the wait at 0:00

Whole frontend suite after merging `develop`: 368 pass. `npm run lint`
reports no error in the exam files.

## Manual tests

Running app on localhost, the backend stopped and started from IntelliJ.
For the time-out cases the page's exam time was set to 1 minute (not
committed).

- [x] Normal answering: nothing about saving flashes or moves.
- [x] Backend stopped, answer picked: "Svaret är valt men har ännu inte
  sparats." and a dashed overview cell. Lämna in: "Provet kan inte lämnas in
  förrän alla svar har sparats." Backend started: the answers saved, and the
  hand-in went through.
- [x] Backend stopped, time ran out with unsaved answers, backend started
  within 90 seconds: the exam handed itself in, with the unsaved answers
  counted.
- [x] Backend kept stopped through the 90 seconds: the hand-in failed with an
  error and the exam stayed open; after the backend started, the answer
  saved and Lämna in went through.
- [ ] Refused answer (4xx): not tested by hand, the server rarely refuses an
  answer; covered by the automated tests.
