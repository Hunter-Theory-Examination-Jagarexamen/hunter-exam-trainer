# Searching the question bank across all subjects

- **Date:** 2026-12-22
- **Branch/commit:** feature/356-question-bank-search
- **Related issues:** #356

## What we tested and why

- Admins can search and list questions from all subjects at once, narrow the
  list to one subject, and combine that with the active/archived filter. The
  backend now searches, filters and splits the list into pages, so the counts
  and page numbers must follow the search.
- Each question shows its subject.
- Adding, editing, moving, archiving, restoring and deleting questions still
  work from the list, and a link from a feedback report opens its question.
- The page stays quick with a much larger question bank.

## How

Automated:

- [x] Backend, full suite: `cd backend && ./mvnw test` (361 tests)
- [x] Frontend, full suite: `cd frontend && npx vitest run` (450 tests)
- [x] `npx tsc -b`, `npm run lint` and `npm run build`

Manual, in the browser, with PostgreSQL:

- [x] A search finds questions from several subjects ("räv" also finds words
  containing it, such as "krävs"), and works together with the subject and the
  active/archived filter.
- [x] A search for `%` finds only the two questions with a percent sign in them.
- [x] A question can be added, moved to another subject, archived and deleted,
  with a green message after each.
- [x] Deleting asks in a pop-up. Escape and "Avbryt" close it and stay at the
  same question.
- [x] The link in a feedback report shows only the reported question. It can be
  archived and restored there, and "Visa alla frågor" shows the whole list.
- [x] A link to a question that doesn't exist (`?question=9999`) says that it
  can't be found.
- [x] "Nästa" starts at the first question of the next page, also when questions
  have images.
- [x] In the phone preview: the search field, filter buttons, pop-up buttons and
  page buttons fit the width.

Speed, with about 1600 questions in a local database (every question copied 15
times), measured in the browser's network tab:

| Request | Time | Size |
|---|---|---|
| Opening the page | 13-14 ms | 10 kB |
| Searching for "räv" or "älg" | 18-22 ms | 9-10 kB |
| Next pages of a search | 15-23 ms | 10 kB |

Not tested: the speed on the deployed app.

## Result

All checked items behaved as described.

## Conclusion

An admin can find a question without knowing its subject, and the page only
loads the 20 questions it shows, however large the bank is.
