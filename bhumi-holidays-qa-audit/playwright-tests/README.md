# Playwright scripts

Install: `npm install` (Playwright 1.49.1). Browsers: `npx playwright install`.

| Purpose | Command |
|---|---|
| Regression suite (guest, blocks all submissions) | `npx playwright test --project=chromium` |
| Responsive sweep | `node responsive-sweep.mjs` |
| Accessibility and timings | `node a11y-perf.mjs` |
| Firefox or WebKit sweep | `node engines-sweep.mjs webkit` |
| Rebuild the spreadsheets and detailed report | `node build-reports.mjs` |

All tests must pass before a release. To test a local build first: `$env:BASE_URL='http://localhost:4173'`, then run the suite.

**Signed-in scripts** need `node session-host.mjs <private folder>`. It opens one window per role, and you type the codes yourself. Keep that folder outside the repository.

**These scripts change live data. Do not run them without approval:** `submit-enquiries.mjs`, `guest-duplicate.mjs`, `traveller-inquiry.mjs`, `agent-send-request.mjs`, `agent-hotel-request.mjs`, `admin-approve-agent.mjs`, `admin-create-agent-coupon.mjs`, `admin-stop-coupon.mjs`, `admin-booking-act.mjs`, `admin-lead-lifecycle.mjs`, `admin-notes.mjs`, `admin-trains.mjs`.
`request-otp.mjs`, `otp-timer.mjs` and `otp-resend.mjs` send login code emails.
