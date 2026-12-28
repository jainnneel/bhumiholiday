# Retest report, 28 December 2026

**Result: 47 of the 49 reported defects are fixed and confirmed on the live site. The 2 ticket defects are fixed for new tickets. One new serious defect was found and fixed, but it still has to be published.**

| Status | Count |
|---|---|
| Fixed, confirmed on the live site | 47 |
| Fixed for new tickets, confirmed by a backend test (BUG-012, BUG-037) | 2 |
| New: fixed, waiting for your push (BUG-050) | 1 |

## Publish this first

**BUG-050:** typing an airport loses the first letter. "goa" suggests Oakland, and "mumbai" does not find Mumbai airport. The fix is in commit `3ded5b1` on this computer. The website publishes when `main` is pushed.

The first audit missed this, because its scripts pasted whole words instead of typing them. The regression suite now types key by key.

## What was checked

- Running backend: identical to the committed code (same SHA-256), with no errors in its log.
- Backend tests: 459 passed, 0 failed. `NewApiClientTest` was left out: it does not compile, because the code it tests was removed around 18 December.
- Regression suite on the new build: all 13 tests passed.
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
- Signup steps 2 to 4, emails and real phones are still not tested.
- `deploy.ps1` does not match the server. The server runs `bhumi.jar`, but the script starts and stops `coupen-0.0.1-SNAPSHOT.jar`. It would stop a different running program on port 8081 and leave the current backend running. Do not use it before it is corrected.
