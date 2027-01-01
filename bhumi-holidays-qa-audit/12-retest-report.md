# Retest report, 28 December 2026

**Result: 48 of the 50 defects are fixed and confirmed on the live site, including the new one found in the retest. The 2 ticket defects are fixed for new tickets. No defect is open.**

| Status | Count |
|---|---|
| Fixed, confirmed on the live site | 48 |
| Fixed for new tickets, confirmed by a backend test (BUG-012, BUG-037) | 2 |

## The new defect

**BUG-050:** typing an airport loses the first letter. "goa" suggests Oakland, and "mumbai" does not find Mumbai airport. Fixed in commit `3ded5b1` and confirmed live in Chromium, Firefox and WebKit.

The first audit missed this, because its scripts pasted whole words instead of typing them. The regression suite now types key by key.

## What was checked

- Running backend: identical to the committed code (same SHA-256), with no errors in its log.
- Backend tests: 459 passed, 0 failed. `NewApiClientTest` was left out, because the code it tested was removed around 18 December. That file is now deleted, so the normal test command works again.
- Regression suite on the live site: all 13 tests passed in Chromium. The tests for typing, refresh and passengers also passed in Firefox and WebKit.
- Signup with a new email: all 4 steps, wrong values, Back, double click, refresh and sign-out. The server also refuses signup without a verified code.
- Live retest as guest, traveller, agent and admin.

## Also confirmed

- AGT-10001 expired by itself after 24 hours and released its coupon. This was blocked in the first audit.

## Live changes made during the retest

| Record | Change |
|---|---|
| AGT-10006 | Created and cancelled ("QA TEST ONE") |
| AGT-10002 | Dummy PNR `QATEST` and a dummy PDF added |
| ENQ-10002 | Notes changed, then cleared |

## Still open

- Tickets created before the fix still show the Gmail address. They are stored as finished PDF files.
- A customer who already has an account can go through all 4 signup steps and is told only at the end that the email exists (read in the code, not tested live). Telling them after the code step would be better.
- The server log warns that the signature check of the WhatsApp webhook is off, because `whatsapp.app-secret` is not set. Someone who knows the address could send fake messages to it.
- `deploy.ps1` does not match the server. The server runs `bhumi.jar`, but the script starts and stops `coupen-0.0.1-SNAPSHOT.jar`. It would stop a different running program on port 8081 and leave the current backend running. Do not use it before it is corrected.
