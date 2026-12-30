# Admin pages for users and subjects on phones

- **Date:** 2026-12-30
- **Branch/commit:** fix/360-admin-pages-on-phones
- **Related issues:** #360

## What we tested and why

- A user's page and Ämnen are clear and easy to use on a phone, and look like
  the other admin pages.
- An administrator's page says nothing about results or sharing.
- The pop-ups fit on a phone. Their shared style is also used in Quiz,
  Övningsprov and the feedback form, so those are checked too.

## How

Automated:

- [x] Frontend, full suite: `cd frontend && npx vitest run` (452 tests)
- [x] `npx tsc -b`, `npx eslint .` and `npm run build`

The backend is unchanged, so its tests were not run.

Manual, in the browser, at 320 px, 390 px and on a computer:

- [x] A user's page: "← Alla användare" looks like a button, and the name,
  email and role are together in the first card.
- [x] An administrator's page has no results card. The card disappears when a
  participant is made administrator and comes back when the role is changed back.
- [x] The progress bars are visible on a participant's page.
- [x] Every button stays inside its card at 320 px, also those with long words
  ("Skapa återställningslänk", "Lämna administratörsrollen").
- [x] The pop-up for deleting a participant fits on a phone. A wrong password
  shows an error in it.
- [x] The buttons in the pop-ups are stacked on a phone, also in Quiz,
  Övningsprov and the feedback form.
- [x] Deleting a question that has been used in a round shows the reason in a
  red box in the pop-up.
- [x] Deleting a subject asks in a pop-up, and a green message shows afterwards.
- [x] After saving a subject, the page goes to the top, where the message is.
- [x] Profil shows the role as "Deltagare" or "Administratör".

Measured with made-up data and long names, in Chromium at seven widths from
320 to 1920 px: Användare, a user's page, Ämnen, Frågor and Profil. Nothing
sticks out of its column, and no page scrolls sideways.

Not tested: the English texts in the browser (the app has no language switch).

## Result

All checked items behaved as described.

One problem was found and not fixed here: after an error in a pop-up, such as a
wrong password, the keyboard focus is lost, and can end up on the page behind.
It affects the admin pop-ups that send a request, and belongs with a shared
component for all pop-ups.

## Conclusion

The two admin pages work on small phones, and their pop-ups and messages look
like those in the rest of the app.
