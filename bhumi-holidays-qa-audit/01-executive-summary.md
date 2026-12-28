# Executive summary

> **Update, 28 December 2026:** the reported defects are fixed. See [12-retest-report.md](12-retest-report.md). The text below describes the state on 27 December.

**Site:** https://www.bhumiholidays.in, tested on 27 December 2026 as guest, traveller, agent and admin.

**Recommendation: CONDITIONAL GO.** The public site is fast, stable and clear, and enquiries reach admin correctly. Fix the "must fix" list in [08-product-improvements.md](08-product-improvements.md) and test signup before real customers arrive. Keep the agent area to test agencies until BUG-005 and BUG-006 are fixed.

## Numbers

| Metric | Count |
|---|---|
| Pages discovered | 36 |
| Pages fully tested | 29 (81% of 36) |
| Pages partially tested | 7 |
| Test cases listed | 167 |
| Executed | 154 |
| Passed | 104 |
| Failed | 50 |
| Blocked | 7 |
| Not run (not approved, or code limit reached) | 6 |
| Unique defects | 49 |

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 11 |
| Low | 19 |
| Trivial | 18 |

| Role | Defects that affect it |
|---|---|
| Guest | 25 |
| Traveller | 20 |
| Agent | 9 |
| Admin | 9 |
| All roles | 4 |

A defect can affect more than one role, so these numbers add up to more than 49.

## Top 10 issues

1. **BUG-001 (High):** any signed-in customer can use another customer's personal coupon. A 50% code turned ₹5,824 into ₹2,912.
2. **BUG-002:** the results bar hides children. It says "2 pax" next to a total for 4 people.
3. **BUG-003:** customers must type passenger names, but admin never receives them.
4. **BUG-004:** the WhatsApp message includes the customer's PAN, GST number and address without saying so.
5. **BUG-005:** an agent's booking request is sent on one click, with no review and no passenger names.
6. **BUG-006:** an issued agent booking shows no PNR, ticket or invoice.
7. **BUG-007:** admin cannot tell apart two agencies with the same name, so a coupon can go to the wrong one.
8. **BUG-009:** the forms accept the same city as start and destination.
9. **BUG-012:** e-tickets show a Gmail address instead of the official email.
10. **BUG-008, 010, 011:** the main dialog, text contrast and form labels do not meet basic accessibility rules.

## Main business risks

- **Lost margin:** personal coupons can be shared without limit (BUG-001).
- **Privacy complaints:** a PAN is sent over chat for a price question (BUG-004).
- **Extra work:** names, PNRs and tickets still travel by phone and WhatsApp (BUG-003, 005, 006).
- **Trust:** the site warns about mismatched contact details, but its tickets show a different email (BUG-012).
- **Expectation gap:** the brief describes railway booking, quotations, agent assignment and a traveller enquiry history. The website does not have these. See [07-business-logic-audit.md](07-business-logic-audit.md).

## What works well

- No console errors, broken images or sideways scrolling: 280 page and size combinations in Chromium, and all public pages in Firefox and WebKit.
- Main content appears in under 0.7 s on a fast connection and about 1.2 s on a simulated slow phone.
- Lost connections are handled honestly. No false success messages were seen.
- A double click never created a duplicate enquiry or booking.
- Price and discount calculations were correct in every case checked, on both the agent and admin side.
- Agent and admin pages had no layout faults at 14 sizes.
- Signing out removes the data from every tab.

## Not covered

Signup steps 2 to 4, emails, request expiry after 24 hours, and real phones. Details: [09-untested-and-blocked.md](09-untested-and-blocked.md).
