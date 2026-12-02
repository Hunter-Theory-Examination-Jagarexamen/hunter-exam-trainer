# Test: The same password rule on register, reset and change password

- **Date:** 2026-12-01
- **Branch / commit:** `fix/284-password-rules`
- **Related issues:** #284

## What we tested and why

A new password must be at least 8 characters and at most 72 bytes in UTF-8
(BCrypt ignores anything after 72 bytes). Before this fix the three places
that set a password checked it differently: change password had no check at
all, and register accepted passwords over 72 bytes.

The rule is now one validation annotation used by all three request bodies,
and one shared function in the frontend used by all three forms. The forms
show the app's own error texts (from `sv.json` / `en.json`): too short, too
long, empty fields, and a wrong current password. The browser's own form
check is turned off on the two password forms, so its popup doesn't replace
the app's texts.

## How

### Backend tests

1. `PasswordValidatorTest`: 8 and 72 characters, and 36 × `é` (72 bytes) are
   accepted; 7 characters, 73 characters and 37 × `é` (74 bytes) are rejected.
2. `PasswordRuleControllerTests` (through the HTTP layer):
    - change password with 7 characters and with 8 spaces answers `400`, and
      the service is never called,
    - change password with a valid password answers `200`,
    - register with a 73-byte password answers `400`.

### Frontend tests

3. `PasswordRecovery.test.tsx`: a too-short password on the reset page shows
   the app's error and nothing is sent.
4. `RegisterForm.test.tsx`: a too-short password shows the app's error.

### Manual test (local, Firefox)

5. **Change password, too short:** logged in as a student, Profil →
   Kontoinställningar, new password of 7 characters in both fields.
6. **Change password, valid:** changed to a valid password, logged out,
   tried the old password, then logged in with the new one.
7. **Register, too long:** a new account with 37 × `å` (74 bytes) as the
   password.
8. **Change password, empty fields:** logged in as admin, clicked
   "Ändra lösenord" with all fields empty.
9. **Change password, wrong current password:** a wrong current password and
   a valid new password.
10. **Change password, confirmation differs:** new password and confirmation
    not the same.

### Automated run

```bash
./mvnw test -Dtest="PasswordValidatorTest,PasswordResetServiceTests"
./mvnw test -Dtest=PasswordRuleControllerTests
./mvnw test
npx vitest run
npx tsc -b
```

## Result

- **Backend, password tests:** `PasswordValidatorTest` and
  `PasswordResetServiceTests` 9 tests, `PasswordRuleControllerTests` 3 tests,
  0 failures.
- **Backend, all tests:** 309 tests, 0 failures.
- **Frontend, all tests:** 360 tests, 1 failure: `RegisterForm.test.tsx`
  still expected the old error text. After updating the text, that file
  passed (9 tests); the other 54 files had passed in the full run.
- **Type check:** `npx tsc -b` without errors.
- **5:** "Lösenordet måste vara minst 8 tecken långt." in light red text.
- **6:** "Lösenordet har ändrats"; the old password gave "Fel e-postadress
  eller lösenord."; the new password logged in.
- **7:** "Lösenordet är för långt."; no account was created.
- **8:** "Vänligen fyll i alla fält." from the app (before the fix the
  browser showed its own "Please fill out this field." popup).
- **9:** "Nuvarande lösenord är fel." (before the fix the backend's English
  text "Current password is incorrect" was shown).
- **10:** "Det nya lösenordet och bekräftelsen matchar inte."
- **Existing passwords:** a user created before the fix logged in with their
  old password (tests 5–9 used existing accounts).
- **Deployed app:** not tested.
