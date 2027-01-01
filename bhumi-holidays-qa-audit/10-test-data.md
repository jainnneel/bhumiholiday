# Test data and live changes

Everything below was created on the live site on 27 December 2026 with your approval.

## Records created

| Record | Name or content | State now | Clean-up |
|---|---|---|---|
| ENQ-10002 | QA_TEST_20261227_QUOTE_02 | New | Delete in Leads |
| ENQ-10003 | QA_TEST_20261227_NOQUOTE_01 | New (status was changed and set back) | Delete in Leads |
| ENQ-10004 | QA_TEST_20261227_CONTACT_04 | New | Delete in Leads |
| ENQ-10005 | QA_TEST_20261227_GROUP_03 | New | Delete in Leads |
| ENQ-10006 | QA_TEST_20261227_NOQUOTE_01 (duplicate) | New | Delete in Leads |
| AGT-10002 | Ahmedabad to Mumbai, 20 Jan 2027 | **Issued. Cannot be undone.** No real ticket exists. | It stays in the totals: 1 booking, ₹200 discount, ₹100 profit |
| AGT-10003 | Ahmedabad to Mumbai, 20 Feb 2027 | Cancelled | None |
| AGT-10004 | QA_TEST Udaipur hotel request | Cancelled | None |
| QATEST5 | 5% agent coupon | Stopped | None |

All enquiries use the agency's own number, +91 89803 45600.

## Changes to existing data

| Item | Before | Now |
|---|---|---|
| Agent application 1 (Neel Travel) | Rejected | **Approved** (the page said that it emails the agent) |
| Show train messages | Off | Off (it was on for about 1 minute) |

## Added on 28 December

| Record | State | Clean-up |
|---|---|---|
| Customer account "Zoë QA O'Brien-Test", company QA_TEST_20261228_SIGNUP | Active, no coupon, signed out | The admin area cannot delete accounts. Remove it in the database if you do not want it. |
| AGT-10006 | Cancelled | None |
| AGT-10002 | Dummy PNR QATEST and a dummy PDF added | None |

## Not touched

ENQ-10001, AGT-10001, coupon TEST-NEEL, all traveller coupons and all other settings.

## Other effects

- Several login code emails went to the three test accounts, most of them to the traveller account.
- The traveller account could not request a new code for about an hour after 5:20 pm.
- The agent account was signed out as part of the test.
