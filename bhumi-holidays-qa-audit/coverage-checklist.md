# Coverage checklist

**Coverage: 29 of 36 pages fully tested (81%). The other 7 were opened and partly tested.** The number 36 is every page found in two discovery passes, counting signed-in versions separately. Details are in `02-page-coverage.xlsx`.

## Final verification

- [x] Menus, footers and links visited again for every role. No new page found.
- [x] Pages compared with the inventory.
- [x] Conditional screens: rejected agent, approved agent, coupon used up, limits, empty states, train messages.
- [x] Desktop and phone sizes for all public, traveller and admin list pages.
- [x] Firefox and WebKit for all public pages.
- [ ] Firefox and WebKit for signed-in pages.
- [x] Cross-role agent booking: request, new fare, issue, cancel.
- [x] Cross-role enquiry: guest to admin.
- [ ] Assignment, quotations and traveller enquiry status: not in the website.
- [x] Failed tests reviewed. Single observations were checked again, and 5 wrong first impressions were removed.
- [x] Every defect has a test case and evidence.
- [x] Spreadsheets opened again and row counts checked.

## Partly tested pages

| Page | Missing |
|---|---|
| Signup | Steps 2 to 4 |
| Agent application (guest) | After the email step |
| My Trips | Upcoming trip, sign-out |
| Agent details | Block |
| Agent coupons | Groups |
| Traveller coupons | Create, edit, delete |
| Settings | Saving values other than train messages |
