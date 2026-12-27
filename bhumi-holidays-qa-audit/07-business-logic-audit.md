# Business logic audit

## How the website works today

1. **Customer enquiry:** guest or traveller sends a form, admin sees a lead (New, Contacted, Quoted, Booked, Lost), and staff continue on WhatsApp or by phone.
2. **Agent booking:** admin approves an agent, the agent searches with an automatic coupon and sends a request, and admin confirms the fare, marks it issued or cancels it.

The two flows are not connected.

## Planned scenarios compared with the website

| Scenario | Result |
|---|---|
| 1. Full enquiry lifecycle | Partly possible. Enquiry to admin works. Assignment to an agent, quotation, acceptance and traveller status do not exist. |
| 2. Quotation rejection and revision | Does not exist. "Quoted" and "Lost" are only labels in admin. |
| 3. Enquiry cancellation | Customers cannot cancel. Admin can choose Lost. Agent requests can only be cancelled by admin, which worked. |
| 4. Agent reassignment | Does not exist. |
| 5. Data consistency | Passed for 4 enquiries and 3 agent requests, except passenger names (BUG-003). |

## Checks of the agent flow

| Step | Agent side | Admin side | Result |
|---|---|---|---|
| Request AGT-10002 | ₹3,844 less ₹192 = ₹3,652 | Same | Match |
| Request AGT-10003, 3 passengers | ₹11,694 less ₹500 = ₹11,194 | Same | Match, ₹500 cap applied |
| Both coupon uses reserved | Normal price, limit message | 2 of 2 | Match, except the home page (BUG-017) |
| Fare changed to ₹4,000 | ₹3,800, "It was ₹3,652" | ₹200 off, old price kept | Match |
| Issued, cost ₹3,700 | Issued | Profit ₹100, 1 booking, ₹200 discount | Match, but no ticket (BUG-006) |
| AGT-10003 cancelled | 1 booking left | 1 of 2 used | Match |

## Confirmed problems

BUG-001 (shared coupons), BUG-002 (hidden children), BUG-003 (names not saved), BUG-005 (no review step), BUG-006 (no ticket), BUG-007 (same names), BUG-009 (same city), BUG-017, BUG-018, BUG-026, BUG-027 and BUG-029.

## Rules that need your decision

| # | Question | What was seen |
|---|---|---|
| 1 | Should railway enquiries be offered at launch? | Hidden by a setting that is off. When on, there is only a checkbox: no stations, class, quota or berth. Group, Contact and Search do not mention trains. |
| 2 | Is 2 the right minimum for group enquiries? | The page is written for ten or more people. The form takes 2 to 999. |
| 3 | May one search have 18 passengers? | 9 adults and 9 children are allowed. Airlines usually limit one booking to 9. |
| 4 | How are infants handled? | Search has no infant option, but the WhatsApp text prints "0 Infant". |
| 5 | May admin issue a request without confirming the fare? | Yes, from "Waiting for us". |
| 6 | May one business have two agent accounts? | Two approved accounts have the same agency, mobile and PAN. There is no warning. |
| 7 | May a traveller coupon be 100%? | The form accepted 100% (saving was blocked by the test). |
| 8 | Is the 50% traveller coupon intended? | It is active, with a maximum saving of ₹5,000. |
| 9 | Is every ticket non-refundable? | The ticket PDF says so. The Terms say it depends on the fare. |
| 10 | Is "3 hours before departure" right for domestic flights? | Printed on every ticket. |
| 11 | Are 5 enquiries per phone number the right limit? | The next one was refused. A family or company may share a number. |
| 12 | Should the coupon page still exist? | /coupon-success still works, but the Terms say new coupons are no longer given at signup. |
| 13 | Is a deadline of 24 clock hours right for agent answers? | The deadline counts clock hours, not office hours. |
