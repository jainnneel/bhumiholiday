# Untested and blocked

Updated on 28 December 2026. Signup, sign-out and request expiry are now tested. The owner tested the emails and real phones.

## Blocked

| Item | Reason | Needed |
|---|---|---|
| Agent application from a new email | Creates a real application | A new mailbox, and you type the code |
| Upcoming trip and check-in reminder | No future ticket on the test accounts | A test ticket with a future date |
| Quotations, assignment, reassignment, enquiry status for travellers | The website does not have them | Your decision |
| Payments, wallet, commission, refunds, reports, content and banner management | The website does not have them | Your decision |

## Not run

| Item | Reason |
|---|---|
| Delete leads, block an agent, coupon groups, create or edit traveller coupons, change other settings | Not approved |

## Limits of this audit

- **Real phones** were tested by the owner. My own phone and tablet tests were simulated in desktop browsers.
- **Browsers:** all public pages ran in Chromium 131, Firefox 132 and WebKit 18.2. WebKit is close to Safari but not the same. Signed-in pages ran in Chromium only.
- **Zoom** was simulated by viewport width.
- **Accessibility:** automated checks and keyboard tests. No screen reader was used.
- **Performance:** measured on one computer. No load test was done.
- **BUG-003 and BUG-004** are based on the data that the page prepared. The final submission was refused by the limit per phone number.
- **E-tickets** were older ones. A new ticket was not created.
- **Session expiry** was not reached during the test.
- No security test was done.
