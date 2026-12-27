# Untested and blocked

## Blocked

| Item | Reason | Needed |
|---|---|---|
| Signup steps 2 to 4 (verify, profile, billing) | Creates a real account | A new mailbox, and you type the code |
| Agent application from a new email | Same | Same |
| Upcoming trip and check-in reminder | No future ticket on the test accounts | A test ticket with a future date |
| Emails to team, agents and customers | No access to the mailboxes | You check the inboxes for ENQ-10002 to 10006 and AGT-10002 to 10004 |
| Expiry of an agent request after 24 hours | Takes 24 hours | Look at AGT-10001 after 28 December, 4:16 pm |
| Quotations, assignment, reassignment, enquiry status for travellers | The website does not have them | Your decision |
| Payments, wallet, commission, refunds, reports, content and banner management | The website does not have them | Your decision |

## Not run

| Item | Reason |
|---|---|
| Delete leads, block an agent, coupon groups, create or edit traveller coupons, change other settings | Not approved |
| Traveller sign-out | The account had reached the hourly limit for login codes because of my tests |

## Limits of this audit

- **No real phones.** Phone and tablet sizes were simulated in desktop browsers.
- **Browsers:** all public pages ran in Chromium 131, Firefox 132 and WebKit 18.2. WebKit is close to Safari but not the same. Signed-in pages ran in Chromium only.
- **Zoom** was simulated by viewport width.
- **Accessibility:** automated checks and keyboard tests. No screen reader was used.
- **Performance:** measured on one computer. No load test was done.
- **BUG-003 and BUG-004** are based on the data that the page prepared. The final submission was refused by the limit per phone number.
- **E-tickets** were older ones. A new ticket was not created.
- **Session expiry** was not reached during the test.
- No security test was done.
