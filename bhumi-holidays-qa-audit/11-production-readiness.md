# Production readiness

## Recommendation: CONDITIONAL GO

The public site can go live after the first six "must fix" items in [08-product-improvements.md](08-product-improvements.md) are fixed and signup has been tested from start to finish. No critical defect was found. Enquiries, the main purpose of the site, were saved correctly in every completed submission.

**The agent area should stay with test agencies** until BUG-005, BUG-006 and BUG-007 are fixed.

This is not a full GO, because signup steps 2 to 4, emails and real phones could not be tested.

## Scores

| Parameter | Score out of 10 | Reason |
|---|---|---|
| Functional correctness | 7 | Enquiries, search, filters, sharing and agent requests work. Names are not saved (BUG-003) and refresh loses the search (BUG-015). |
| UI consistency | 7 | One clean design. Logo, date formats and capital letters are inconsistent (BUG-034, 040, 041). |
| User experience | 7 | Clear forms, errors and recovery. The return calendar and hidden children confuse (BUG-002, 019). |
| Mobile experience | 7 | No overflow at 9 phone and tablet sizes. The results page is crowded (BUG-013, 014). |
| Business logic | 6 | Calculations are right. Shared coupons (BUG-001) and equal cities (BUG-009) are not. |
| Agent usability | 5 | Easy to search and send. No review step, names, cancel button or ticket (BUG-005, 006). |
| Admin usability | 7 | Tidy, safe confirmations, good search and export. Same-name agencies and lost notes are risky (BUG-007, 025). |
| Performance | 9 | Main content in 0.3 to 0.7 s, about 1.2 s on a slow phone. Login codes take 4 to 5 s (BUG-030). |
| Accessibility | 5 | Admin pages are clean. Public pages fail on contrast, labels and the main dialog (BUG-008, 010, 011). |
| Customer trust | 6 | Very good payment advice and honest wording. A Gmail address on tickets, hidden PAN sharing and no reviews or registration details (BUG-004, 012). |
| Conversion readiness | 6 | Short form and a clear promise. Two services have no button, and quotes cannot be attached (BUG-023, 024). |
| Overall product quality | 7 | A solid base with a short list of important corrections. |

The scores are my judgement from the findings above. They are not a formula.

## Before you announce the site

1. Fix the "must fix" list and run the regression suite. All tests should pass.
2. Test signup with a new mailbox.
3. Check that the emails for the test enquiries arrived.
4. Open the main pages on one Android phone and one iPhone.
5. Delete the test enquiries listed in [10-test-data.md](10-test-data.md).
6. Decide the open rules in [07-business-logic-audit.md](07-business-logic-audit.md), starting with railway enquiries and the 50% coupon.
