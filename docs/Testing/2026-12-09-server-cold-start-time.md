# Test: Server cold start time

- **Date:** 2026-12-09
- **Branch / commit:** `fix/327-clear-swedish-messages`
- **Related issues:** #327

## What we tested and why

The deployed backend (Render, free plan) goes to sleep when nobody uses it, and
the first request wakes it up. The app's banner said the start could take "up
to a minute", and both the banner and each request gave up after 90 seconds.
Testers who registered while the server was starting saw a red "Det går inte
att nå servern" message and gave up.

## How

On the deployed app (`jagarquizzen.vercel.app`), after the backend had been
idle long enough to sleep: opened the login page, logged in, and timed from
opening the page.

## Result

| Time | What happened |
|------|---------------|
| 0:05 | Orange banner: "Servern startar…" |
| 1:28 | Banner turned red (gave up after 90 s) |
| 1:58 | The login request gave up (90 s after pressing "Logga in"): red text under the form |
| 2:35 | "Försök igen" on the banner reached the server: the banner disappeared |
| ~2:40 | A new login went through |

The server took about **2½ minutes** to start. Testers had reported about
3 minutes.

## Changes made from this

- Banner text: "Servern startar. Det kan ta upp till tre minuter…"
- The banner and each request now wait **5 minutes** before giving up
  (3 minutes measured, plus margin).

## Still to do

- Measure again (after the backend has slept) to confirm the range.
- Register and log in while the server is starting, after the form change in
  #327, and note what the user sees.
