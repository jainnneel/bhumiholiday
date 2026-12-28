# Detailed bug report

Site: https://www.bhumiholidays.in, tested on 27 December 2026 and retested on 28 December 2026. 50 unique defects, ordered by severity. All were seen in Chromium. No console errors were involved in any of them.

## High

### BUG-001 — A personal "exclusive" coupon can be used by any other signed-in customer, including a 50% one

| Property | Details |
|---|---|
| Severity | High |
| Priority | P1 |
| Category | Business Logic |
| Role | Traveller |
| Module | Coupons |
| Page | Search (signed in) |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Signed in as the test traveller, whose own coupon is 5%. Another customer's code is known (admin lists a 50% code that starts with BHGAJ).

**Steps to reproduce**

1. Open /search and click Change next to the applied coupon.
2. Type the other customer's code and click Apply.
3. Click Search Flights for Ahmedabad to Mumbai.

**Expected result:** A code shown to one customer as "Your exclusive coupon" works only for that customer.

**Actual result:** The code is accepted. A ₹5,824 fare is shown as ₹2,912, and that price goes into the inquiry. Admin itself says "Any signed-in customer who knows a code can use it."

**Business impact:** One leaked code gives everyone 50% off. Staff must honour the price or argue with the customer, and at 50% the agency loses money on every ticket.

**Evidence**

- [screenshots/traveller/coupon-other-applied.png](screenshots/traveller/coupon-other-applied.png)
- [screenshots/admin/coupons.png](screenshots/admin/coupons.png)

**Suggested fix:** Link personal codes to one account, and give shared promotion codes a separate type with limits and an expiry date. Until then, delete or lower the 50% code.

**Retesting acceptance criteria:** Applying another account's personal code shows a clear "not valid for your account" message and the fare does not change.

**Status:** Fixed. 28 Dec 2026, live site: the other customer's code is refused with "isn't valid for your account".

---

### BUG-050 — The first letter is lost when typing an airport

| Property | Details |
|---|---|
| Severity | High |
| Priority | P1 |
| Category | Functional |
| Role | Guest, Traveller, Agent |
| Module | Flight search |
| Page | Search |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1280x850, 390x850 |
| Reproducibility | Always |

**Preconditions:** Found on 28 December 2026 during the retest.

**Steps to reproduce**

1. Click the To field, which already holds an airport.
2. Type goa on the keyboard, then try mumbai.

**Expected result:** The field shows what was typed and suggests Goa and Mumbai.

**Actual result:** The first letter disappears. "goa" becomes "oa" and suggests Oakland. "mumbai" becomes "umbai" and Mumbai airport (BOM) is not offered. Same in Chromium, Firefox and WebKit.

**Business impact:** Customers cannot find common airports in the main tool of the site, or pick a wrong one.

**Evidence**

- Regression test "BUG-050" in regression.spec.mjs

**Suggested fix:** Do not let the field reset itself when its own typing clears the chosen airport.

**Retesting acceptance criteria:** Typing goa, mumbai and delhi key by key keeps every letter and offers the right airports.

**Status:** Fixed, not live yet. 28 Dec 2026, new build on this computer: goa, mumbai and delhi keep every letter in Chromium, Firefox and WebKit. Commit 3ded5b1 still has to be pushed.

## Medium

### BUG-002 — Results bar hides children, so "2 pax" is shown next to a total for 4 people

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Business Logic |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open /search. Choose 1 adult and 2 children, then search.
2. Look at the passenger box in the bar above the results.
3. Press + once in that box and click Search again.

**Expected result:** The bar shows adults and children, or the real total of passengers.

**Actual result:** The bar shows "1 pax" while the total is for 3 people. After pressing + it shows "2 pax" while the search uses 2 adults and 2 children (₹23,752 for 4). Children cannot be seen or removed there.

**Business impact:** Families see a total that does not match the passenger count, and can ask for the wrong number of seats.

**Evidence**

- [screenshots/evidence/pax-bar-ignores-children.png](screenshots/evidence/pax-bar-ignores-children.png)
- [screenshots/evidence/pax-bar-second-search.png](screenshots/evidence/pax-bar-second-search.png)
- [screenshots/search/pax-results.png](screenshots/search/pax-results.png)

**Suggested fix:** Show "2 adults, 2 children" in the bar and let users change both.

**Retesting acceptance criteria:** The bar always matches the passengers used for the total, for any mix of adults and children.

**Status:** Fixed. 28 Dec 2026, live site: the bar shows adults and children. 2 + 2 travellers: total ₹19,656 for 4 (total read on the same build locally).

---

### BUG-003 — Passenger names are mandatory in the flight inquiry but are not sent to the admin lead

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Functional |
| Role | Guest, Traveller |
| Module | Flight inquiry |
| Page | Inquiry dialog |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Any flight result.

**Steps to reproduce**

1. Click Inquiry on a flight and fill the passenger names, email and mobile.
2. Click Send inquiry and look at the data sent to /leads.

**Expected result:** Names that the customer must type are saved with the enquiry.

**Actual result:** The request holds the flight, fare, coupon, email and phone, but no passenger name. The names are only in the WhatsApp text, which the customer may never send. (The final submission was refused by the per-number limit, so this is based on the request itself.)

**Business impact:** Staff must ask for the names again. The customer typed them for nothing.

**Evidence**

- [screenshots/traveller/inquiry-prefilled.png](screenshots/traveller/inquiry-prefilled.png)
- [screenshots/traveller/inquiry-sent.png](screenshots/traveller/inquiry-sent.png)

**Suggested fix:** Save the passenger names in the lead, or stop asking for them at this step.

**Retesting acceptance criteria:** After an inquiry with 2 named passengers, both names are on the lead in admin and in the CSV.

**Status:** Fixed. 28 Dec 2026, live site: passenger names are in the data sent to admin.

---

### BUG-004 — The WhatsApp text silently includes the customer's PAN, GST number and full address

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | UX |
| Role | Traveller |
| Module | Flight inquiry |
| Page | Inquiry dialog |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Signed-in traveller with billing details saved.

**Steps to reproduce**

1. Search, click Inquiry, fill the names and send.
2. Read the message behind the Open WhatsApp button.

**Expected result:** The customer is told that billing details will be in the message, or the PAN is masked.

**Actual result:** The text has a "CONTACT & BILLING DETAILS" block with the full PAN, GST number and address. The dialog never shows or mentions them.

**Business impact:** A sensitive ID is sent over chat for a simple price question. This can upset customers and is a privacy risk.

**Evidence**

- [screenshots/traveller/inquiry-sent.png](screenshots/traveller/inquiry-sent.png)
- Message text read during the test (not stored: it contains a PAN)

**Suggested fix:** Leave the PAN, GST number and address out. Staff can read them in the account when an invoice is needed.

**Retesting acceptance criteria:** The WhatsApp text for a signed-in customer has no PAN, GST number or address.

**Status:** Fixed. 28 Dec 2026, live site: the WhatsApp text has no PAN, GST number or address.

---

### BUG-005 — "Send booking request" sends at once, without a review step or passenger details

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | UX |
| Role | Agent |
| Module | Agent booking |
| Page | Agent search results |
| URL | https://www.bhumiholidays.in/agent |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Approved agent.

**Steps to reproduce**

1. Search a flight in the agent area.
2. Click Send booking request on any card.

**Expected result:** A short review step (flight, date, passengers, price) that also collects passenger names.

**Actual result:** One click creates the request and reserves a coupon use. No names or contact are asked, and the WhatsApp text does not ask for them. The How Payment Works page says a request is sent "with the passenger names".

**Business impact:** A wrong click uses up a limited coupon for up to 24 hours, and staff cannot issue any ticket without chasing the agent for names.

**Evidence**

- [screenshots/agent/results.png](screenshots/agent/results.png)
- [screenshots/agent/request-sent-1-0.png](screenshots/agent/request-sent-1-0.png)

**Suggested fix:** Add a confirmation step with passenger names, and let the agent cancel a request that is still waiting.

**Retesting acceptance criteria:** A request cannot be sent without a review step, and admin sees the passenger names on it.

**Status:** Fixed. 28 Dec 2026, live site: review step, names required, one request on a double click, agent can cancel.

---

### BUG-006 — An issued agent booking shows no PNR, ticket or invoice

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Functional |
| Role | Agent |
| Module | My enquiries |
| Page | My enquiries |
| URL | https://www.bhumiholidays.in/agent/enquiries |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Admin marked AGT-10002 as issued.

**Steps to reproduce**

1. Sign in as the agent and open My enquiries.
2. Look at AGT-10002 (Issued).

**Expected result:** The PNR, a ticket download or at least the next step.

**Actual result:** Only the status "Issued" and the price are shown. The WhatsApp button is gone too. Admin was not asked for a PNR or a file when marking it issued.

**Business impact:** The agent must call or message for every ticket, which is the daily work this area should remove.

**Evidence**

- [screenshots/agent/enquiries-final.png](screenshots/agent/enquiries-final.png)
- [screenshots/admin/booking-mark-issued.png](screenshots/admin/booking-mark-issued.png)

**Suggested fix:** Ask for the PNR (and ticket file) in Mark issued, and show both to the agent.

**Retesting acceptance criteria:** After Mark issued, the agent sees the PNR and can download the ticket.

**Status:** Fixed. 28 Dec 2026, live site: the agent sees the PNR and downloads the same PDF that admin added.

---

### BUG-007 — Agents with the same agency name cannot be told apart in admin

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | UX |
| Role | Admin |
| Module | Agents, Agent coupons, Agent bookings |
| Page | Agent coupons |
| URL | https://www.bhumiholidays.in/admin/agent-coupons |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Two approved agents are named "Neel Travel".

**Steps to reproduce**

1. Open Agent coupons and open the "For" list.
2. Open Agents and Agent bookings.

**Expected result:** The email, mobile or an ID is shown next to the name.

**Actual result:** The list shows "Neel Travel" twice with nothing else. The agent list and booking cards also look the same (same agency, person and city).

**Business impact:** A coupon or a confirmed fare can go to the wrong agency.

**Evidence**

- [screenshots/admin/agent-coupon-form.png](screenshots/admin/agent-coupon-form.png)
- [screenshots/admin/agents-totals.png](screenshots/admin/agents-totals.png)
- [screenshots/admin/agent-bookings-live.png](screenshots/admin/agent-bookings-live.png)

**Suggested fix:** Show "Neel Travel (email)" in the list, on agent rows and on booking cards.

**Retesting acceptance criteria:** With two agencies of the same name, each one can be identified on all three pages without opening it.

**Status:** Fixed. 28 Dec 2026, live site: the email is shown in the list, on agents and on bookings.

---

### BUG-008 — The inquiry dialog cannot be used properly with a keyboard, and the page scrolls behind it

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Accessibility |
| Role | Guest, Traveller |
| Module | Flight inquiry |
| Page | Inquiry dialog |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Search and open Inquiry on a result.
2. Press Tab 12 times.
3. Scroll the mouse wheel over the dark area.

**Expected result:** Focus moves into the dialog and stays there. The page behind does not move.

**Actual result:** All 12 Tab stops were on the page behind the dialog. The page behind scrolled by 1,164 px.

**Business impact:** Keyboard and screen reader users cannot complete the main conversion step (WCAG 2.4.3, 2.1.1).

**Evidence**

- [screenshots/search/inquiry-modal.png](screenshots/search/inquiry-modal.png)

**Suggested fix:** Move focus into the dialog on open, trap it, return it on close, and lock page scrolling.

**Retesting acceptance criteria:** Tab only moves inside the dialog, Escape closes it and focus returns to the Inquiry button.

**Status:** Fixed. 28 Dec 2026, live site: focus stays in the dialog and returns after Escape. The page behind does not move.

---

### BUG-009 — The same city is accepted as start and destination in the quote and group forms

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Functional |
| Role | Guest |
| Module | Quote form, Group form |
| Page | Check my quote |
| URL | https://www.bhumiholidays.in/check-my-quote |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Leave "Travelling from" as Ahmedabad and type Ahmedabad as the destination.
2. Choose a month and click Continue.

**Expected result:** An error such as "Choose a different destination".

**Actual result:** The form moves to step 2 and shows "Ahmedabad to Ahmedabad". The group form also accepts Goa to goa. Flight search blocks this correctly.

**Business impact:** Staff receive enquiries that cannot be quoted.

**Evidence**

- [screenshots/evidence/quote-same-city-accepted.png](screenshots/evidence/quote-same-city-accepted.png)

**Suggested fix:** Compare both cities without case or spaces, and show an error under Destination.

**Retesting acceptance criteria:** Both forms refuse equal cities in any letter case.

**Status:** Fixed. 28 Dec 2026, live site: both forms say "Choose a different destination".

---

### BUG-010 — Text contrast is below the WCAG AA level on all public pages

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Accessibility |
| Role | Guest, Traveller, Agent |
| Module | All |
| Page | All public pages |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Run axe-core on each public page, or look at the grey labels in the flight search form.

**Expected result:** At least 4.5:1 for normal text.

**Actual result:** axe reports contrast failures on all 20 scanned pages, for example the 10 px labels FROM, TO and TRAVEL DATE at 2.53:1. The dashboard, coupon page and agent search are affected too. Admin pages have none.

**Business impact:** Senior customers and people on a phone in sunlight cannot read the form labels.

**Evidence**

- [screenshots/responsive/search-1440.png](screenshots/responsive/search-1440.png)
- sanitized-logs/a11y-perf-public.json

**Suggested fix:** Use a darker grey (for example #6b7280 or darker on white) and at least 12 px for labels.

**Retesting acceptance criteria:** axe shows no color-contrast violations on these pages.

**Status:** Fixed. 28 Dec 2026, live site: axe found no violations on 20 public pages.

---

### BUG-011 — Contact, login and OTP fields have no linked labels, and contact errors are not linked to fields

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Accessibility |
| Role | Guest |
| Module | Contact, Login, Signup |
| Page | Contact |
| URL | https://www.bhumiholidays.in/contact |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Inspect the fields on /contact, /login and the OTP step with a screen reader or the accessibility tree.
2. Submit the empty contact form.

**Expected result:** Each field has a label, errors are linked to their field, and focus moves to the first error.

**Actual result:** None of the contact fields or the login email is linked to its visible label. The subject list has no name at all (axe: critical). After an empty submit, focus stays on the button and no field is marked invalid. The 6 OTP boxes have no names, no auto-fill hint and no automatic focus. The quote form does this correctly.

**Business impact:** Screen reader users cannot tell the fields apart, and phones cannot suggest the OTP.

**Evidence**

- [screenshots/forms/contact-empty.png](screenshots/forms/contact-empty.png)
- [screenshots/auth/otp-mobile.png](screenshots/auth/otp-mobile.png)

**Suggested fix:** Reuse the label and error pattern of the quote form. Add autocomplete="one-time-code" to the OTP input.

**Retesting acceptance criteria:** axe shows no select-name violation, and a screen reader reads each label and error.

**Status:** Fixed. 28 Dec 2026, live site: all fields are labelled, errors are linked, the code field supports auto-fill.

---

### BUG-012 — E-tickets show a Gmail address instead of the official email

| Property | Details |
|---|---|
| Severity | Medium |
| Priority | P2 |
| Category | Content |
| Role | Traveller |
| Module | E-ticket |
| Page | My Trips, ticket PDF |
| URL | https://www.bhumiholidays.in/dashboard |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Account with older tickets (created 2 May and 19 December 2026).

**Steps to reproduce**

1. Open My Trips and download any ticket.
2. Compare the header with the Contact page.

**Expected result:** info@bhumiholidays.in and the full office address.

**Actual result:** The PDF shows BHUMIHOLIDAY@GMAIL.COM and a shortened address.

**Business impact:** The site tells customers to be careful with contact details that do not match. The most important document then has a different email.

**Evidence**

- Ticket PDFs downloaded in the test (not stored: they contain names)

**Suggested fix:** Use the same business details as the website in the ticket template.

**Retesting acceptance criteria:** A newly created ticket shows the official email and address.

**Status:** Fixed for new tickets. 28 Dec 2026, automated backend test: a new ticket has the official email, correct text and one page. Not created on the live site. Tickets made before the fix keep the old text.

## Low

### BUG-013 — Floating WhatsApp button covers the Inquiry button on phones

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UI |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 390x844 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Search on a phone-size screen.
2. Look at the second result without scrolling.

**Expected result:** The main button stays free.

**Actual result:** The round WhatsApp button lies on top of the green Inquiry button. Both are green with the same icon.

**Business impact:** Customers can tap the general chat instead of sending the flight inquiry.

**Evidence**

- [screenshots/evidence/mobile-whatsapp-covers-inquiry.png](screenshots/evidence/mobile-whatsapp-covers-inquiry.png)

**Suggested fix:** Hide the floating button on result lists, or move it above the cards' action area.

**Retesting acceptance criteria:** At 320 to 430 px width no result button is covered at any scroll position where it is fully visible.

**Status:** Fixed. 28 Dec 2026, live site: no overlap at any of the checked scroll positions at 390 px.

---

### BUG-014 — The sticky search bar fills over a quarter of a phone screen and cuts off city names

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UI |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 390x844 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Search on a phone-size screen and scroll the results.

**Expected result:** A slim one-line summary that opens when tapped.

**Actual result:** The header and bar take about 235 of 844 px, and the cities read "Ahmeda…" and "Mumbai, …".

**Business impact:** Little room for results, and the route cannot be checked.

**Evidence**

- [screenshots/search/mobile-results-scrolled.png](screenshots/search/mobile-results-scrolled.png)

**Suggested fix:** Collapse it to "AMD → BOM, 28 Dec, 1 adult" with an Edit button.

**Retesting acceptance criteria:** The sticky area is at most about 15% of the height, and the route is readable.

**Status:** Fixed. 28 Dec 2026, live site: header and bar take 13% of the height, and the route is readable.

---

### BUG-015 — Refreshing /search loses the search and results

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Functional |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open /search and click Search Flights.
2. Refresh the page.

**Expected result:** The same search is shown again.

**Actual result:** The address stays /search and the page returns to the empty form. Searches started from a route page, and shared flight links, do keep the search in the address.

**Business impact:** Customers lose their search and cannot bookmark or share it.

**Evidence**

- Re-checked in recheck-3.mjs

**Suggested fix:** Write the search to the address on /search too.

**Retesting acceptance criteria:** After a search on /search, a refresh shows the same route, date and passengers.

**Status:** Fixed. 28 Dec 2026, live site: the same results return after a refresh.

---

### BUG-016 — A removed coupon comes back after a refresh

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Functional |
| Role | Traveller |
| Module | Coupons |
| Page | My Trips |
| URL | https://www.bhumiholidays.in/dashboard |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Click Remove Coupon.
2. Refresh the page.

**Expected result:** The coupon stays removed.

**Actual result:** It is applied again without a message. While it is removed, the page still says "Search domestic flights with your coupon applied."

**Business impact:** The choice is ignored and prices change without explanation.

**Evidence**

- [screenshots/traveller/coupon-removed.png](screenshots/traveller/coupon-removed.png)

**Suggested fix:** Remember the choice, and change the text while no coupon is applied.

**Retesting acceptance criteria:** After removal and refresh, Apply Coupon is still offered.

**Status:** Fixed. 28 Dec 2026, live site: the coupon stays removed.

---

### BUG-017 — Agent home says the coupon is active when it is used up

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Business Logic |
| Role | Agent |
| Module | Agent area |
| Page | Agent home |
| URL | https://www.bhumiholidays.in/agent |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Coupon with 2 uses, both reserved.

**Steps to reproduce**

1. Open the agent home page.
2. Open My coupons.

**Expected result:** Both pages show the same state.

**Actual result:** Home says "Active coupon, 5% off flights… Applied by itself." My coupons says "Used up", and results say "Your coupon has reached its limit."

**Business impact:** The agent promises a discount to a customer that is not applied.

**Evidence**

- [screenshots/agent/search-exhausted.png](screenshots/agent/search-exhausted.png)
- [screenshots/agent/enquiries-exhausted.png](screenshots/agent/enquiries-exhausted.png)

**Suggested fix:** Use the My coupons state on the home page.

**Retesting acceptance criteria:** With no uses left, home shows "Used up".

**Status:** Fixed. 28 Dec 2026, live site: home and My coupons both say "Used up".

---

### BUG-018 — After the fare is confirmed, the agent's WhatsApp text still asks to confirm it, and no payment step is shown

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Content |
| Role | Agent |
| Module | My enquiries |
| Page | My enquiries |
| URL | https://www.bhumiholidays.in/agent/enquiries |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Admin confirmed the fare of AGT-10002.

**Steps to reproduce**

1. Open My enquiries and read the message behind Open WhatsApp.

**Expected result:** A message such as "I accept the fare", and a link to the bank details.

**Actual result:** The text still ends with "Please confirm the fare." The card says "Our team confirmed this price." but not how to pay.

**Business impact:** Confusing messages for staff, and bookings wait because the agent does not know the next step.

**Evidence**

- [screenshots/agent/enquiries-confirmed.png](screenshots/agent/enquiries-confirmed.png)

**Suggested fix:** Change the text by status and show the payment steps on confirmed requests.

**Retesting acceptance criteria:** A confirmed request shows the payment step and a matching message.

**Status:** Fixed. 28 Dec 2026, live site: payment steps are shown, and the message says "I accept the confirmed price".

---

### BUG-019 — Return calendar in the group form opens on a month with no selectable day

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UX |
| Role | Guest |
| Module | Group form |
| Page | Group Bookings |
| URL | https://www.bhumiholidays.in/group-booking |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Choose 20 Jan 2027 as the departure date.
2. Open the return date.

**Expected result:** The calendar opens on January 2027.

**Actual result:** It opens on December 2026, where every day is grey.

**Business impact:** The form looks broken, and some customers will stop here.

**Evidence**

- [screenshots/forms/group-same-day-return.png](screenshots/forms/group-same-day-return.png)

**Suggested fix:** Open the return calendar on the departure month.

**Retesting acceptance criteria:** The first view of the return calendar always has selectable days.

**Status:** Fixed. 28 Dec 2026, live site: the calendar opens on the departure month.

---

### BUG-020 — Digits-only and symbol-only names and destinations are accepted

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Functional |
| Role | Guest, Traveller |
| Module | Quote, group and inquiry forms |
| Page | Check my quote |
| URL | https://www.bhumiholidays.in/check-my-quote |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Enter 12345 as the destination.
2. In step 2 enter 1234 or @@@ as the name.
3. In the flight inquiry enter 123 and @@ as passenger names.

**Expected result:** At least one letter is needed.

**Actual result:** All values are accepted without a message.

**Business impact:** Spam and unusable leads. Airline names must match the photo ID.

**Evidence**

- Values recorded in enquiry-form-step2.mjs and traveller-coupon-change.mjs

**Suggested fix:** Require at least one letter in any script. Keep allowing apostrophes, hyphens and Indian scripts.

**Retesting acceptance criteria:** "123" and "@@" are refused, while "Zoë O'Brien" and "श्री शर्मा" are accepted.

**Status:** Fixed. 28 Dec 2026, live site: 1234 and @@@ are refused. Zoë O'Brien and श्री शर्मा are accepted.

---

### BUG-021 — The airline filter finds nothing when the name has a space before or after it

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Functional |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Search, then type " IndiGo " with spaces in the Airline filter.

**Expected result:** The same 15 flights as for "IndiGo".

**Actual result:** 0 flights.

**Business impact:** Phone keyboards often add a space after a suggestion, so results disappear for no visible reason.

**Evidence**

- Re-checked in recheck-2.mjs

**Suggested fix:** Trim the filter text.

**Retesting acceptance criteria:** "IndiGo" and " IndiGo " give the same result.

**Status:** Fixed. 28 Dec 2026, live site: the same 16 flights with and without spaces.

---

### BUG-022 — Airport suggestions cannot be chosen with the arrow keys and Enter

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Accessibility |
| Role | Guest, Traveller, Agent |
| Module | Flight search |
| Page | Search |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Type goa in the To field.
2. Press the down arrow and Enter.

**Expected result:** The first airport is chosen.

**Actual result:** Nothing is chosen and the text stays "goa". Tab does reach the suggestions. The field is not announced as a list for screen readers.

**Business impact:** Slower for agents who search all day, and hard for screen reader users.

**Evidence**

- [screenshots/search/autocomplete-goa.png](screenshots/search/autocomplete-goa.png)

**Suggested fix:** Use the standard combobox pattern with arrow keys.

**Retesting acceptance criteria:** Arrow down and Enter fill the field.

**Status:** Fixed. 28 Dec 2026, live site: arrow down and Enter choose the airport (affected by BUG-050 until the new build is live).

---

### BUG-023 — Three items in the footer Services list look like links but do nothing

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UI |
| Role | Guest, Traveller |
| Module | Footer |
| Page | All public pages |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Scroll to the footer.
2. Click Domestic Flights, Hotels or Holiday Packages.

**Expected result:** Each opens a page, like the items around them.

**Actual result:** They are plain text in the same style as real links.

**Business impact:** Visitors who want hotels or packages reach a dead end.

**Evidence**

- [screenshots/evidence/footer-dead-items-and-logo.png](screenshots/evidence/footer-dead-items-and-logo.png)

**Suggested fix:** Link them to /search and to the enquiry form.

**Retesting acceptance criteria:** Every item in the list opens a page.

**Status:** Fixed. 28 Dec 2026, live site: every item is a link.

---

### BUG-024 — The International flights and Hotels cards on the home page have no action

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UX |
| Role | Guest |
| Module | Home |
| Page | Home |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Scroll to "What we help with" and compare the five cards.

**Expected result:** Each service has a clear next step.

**Actual result:** Three cards have a link. International flights and Hotels say "Tell us…" and "Send us…" but offer no button.

**Business impact:** Lost enquiries for the services where customers need the agency most.

**Evidence**

- [screenshots/evidence/home-cards-without-link.png](screenshots/evidence/home-cards-without-link.png)

**Suggested fix:** Add "Send your trip" links that open the enquiry form.

**Retesting acceptance criteria:** All five cards have a working link.

**Status:** Fixed. 28 Dec 2026, live site: all five cards have a link.

---

### BUG-025 — Typed lead notes are lost without a warning

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UX |
| Role | Admin |
| Module | Leads |
| Page | Leads |
| URL | https://www.bhumiholidays.in/admin/leads |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Type a note on a lead.
2. Open Agents, or refresh, without clicking Save notes.

**Expected result:** The note is saved, or a warning is shown.

**Actual result:** The text is gone. The status list on the same card saves by itself, so users expect the same for notes.

**Business impact:** Call details are lost.

**Evidence**

- [screenshots/admin/lead-notes.png](screenshots/admin/lead-notes.png)

**Suggested fix:** Save notes when leaving the field, or warn before leaving.

**Retesting acceptance criteria:** A note is still there after moving to another page.

**Status:** Fixed. 28 Dec 2026, live site: notes are saved when leaving the field.

---

### BUG-026 — "Reply promised: by 9:30 AM tomorrow" is stored without a date

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Business Logic |
| Role | Admin |
| Module | Leads |
| Page | Leads and CSV |
| URL | https://www.bhumiholidays.in/admin/leads |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open a lead that was sent after office hours.
2. Download the CSV.

**Expected result:** A real date and time, such as 28 Dec, 9:30 am.

**Actual result:** The words "by 9:30 AM tomorrow" are stored as text and shown in admin and in the CSV. On the next day they point to the wrong day.

**Business impact:** Staff can miss the reply time that the website promised.

**Evidence**

- [screenshots/admin/leads.png](screenshots/admin/leads.png)

**Suggested fix:** Store the promised date and time, and show it as a date.

**Retesting acceptance criteria:** The card and the CSV show a date that stays correct on later days.

**Status:** Fixed. 28 Dec 2026, live site: new leads store the date. Older ones show the day of the promise.

---

### BUG-027 — Admin shows "50% off" for an agent coupon that can only give 5%

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Content |
| Role | Admin |
| Module | Agent coupons |
| Page | Agent coupons |
| URL | https://www.bhumiholidays.in/admin/agent-coupons |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Settings limit agent flight discounts to 5%.

**Steps to reproduce**

1. Look at the coupon TEST-NEEL in the list.
2. Compare it with request AGT-10001.

**Expected result:** The list shows what the agent really gets, or a note about the limit.

**Actual result:** The list says "50% off, flights". The booking got ₹275 off ₹5,513, which is 5%.

**Business impact:** Admin promises a discount that the system will not give.

**Evidence**

- [screenshots/admin/agent-coupons.png](screenshots/admin/agent-coupons.png)
- [screenshots/admin/agent-bookings.png](screenshots/admin/agent-bookings.png)

**Suggested fix:** Show "50% (limited to 5% by Settings)", or refuse values above the limit.

**Retesting acceptance criteria:** The shown percentage matches the discount on a booking.

**Status:** Fixed. 28 Dec 2026, live site: shows "Entered as 50%, limited to 5% in Settings".

---

### BUG-028 — An approved agent still sees the empty application form

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | UX |
| Role | Agent |
| Module | Agent application |
| Page | Agent account |
| URL | https://www.bhumiholidays.in/agent/apply |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** Approved agent, signed in.

**Steps to reproduce**

1. Open /agent/apply.

**Expected result:** A redirect to the agent area, or "You are already approved".

**Actual result:** The full application form is shown and looks ready to be sent again.

**Business impact:** Repeat applications and confusion.

**Evidence**

- Observed in agent-signout.mjs

**Suggested fix:** Redirect approved agents to /agent.

**Retesting acceptance criteria:** An approved agent never sees the form.

**Status:** Fixed. 28 Dec 2026, live site: an approved agent is sent to the agent area.

---

### BUG-029 — The same enquiry sent twice creates two leads with no hint

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Business Logic |
| Role | Guest, Admin |
| Module | Leads |
| Page | Leads |
| URL | https://www.bhumiholidays.in/admin/leads |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Send the same trip with the same name and number twice.
2. Open Leads.

**Expected result:** The second lead is linked to the first, or marked as a repeat.

**Actual result:** ENQ-10003 and ENQ-10006 are identical and appear as two separate new leads. (A double click on Send creates only one, which is correct.)

**Business impact:** Two staff members may contact the same customer with different prices.

**Evidence**

- [screenshots/responsive-admin/admin-leads-390.png](screenshots/responsive-admin/admin-leads-390.png)

**Suggested fix:** Show "Same number as ENQ-10003" on the lead.

**Retesting acceptance criteria:** A repeat from the same number is marked in the list.

**Status:** Fixed. 28 Dec 2026, live site: the lead shows "Same number as ENQ-10005".

---

### BUG-030 — Sending the login code takes about 4 to 5 seconds

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Performance |
| Role | Guest |
| Module | Login |
| Page | Login |
| URL | https://www.bhumiholidays.in/login |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always (2 of 2 measured) |

**Preconditions:** None.

**Steps to reproduce**

1. Enter an email and click Send OTP.
2. Measure the time until the code boxes appear.

**Expected result:** The next step appears within about 1 second.

**Actual result:** 3.7 s and 4.9 s. The button does show "Sending OTP...".

**Business impact:** Every sign-in feels slow, and impatient users click again or leave.

**Evidence**

- Timings from otp-timer.mjs and otp-resend.mjs

**Suggested fix:** Send the email in the background and show the code step at once.

**Retesting acceptance criteria:** The code boxes appear in under 1.5 s.

**Status:** Fixed. 28 Dec 2026, live site: the code step appeared after 0.3 s.

---

### BUG-031 — Main content is not marked up on key pages, and heading levels skip

| Property | Details |
|---|---|
| Severity | Low |
| Priority | P3 |
| Category | Accessibility |
| Role | Guest |
| Module | All |
| Page | Home, Search, Signup, Contact, Login |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Run axe-core with the best-practice rules.

**Expected result:** One main area per page, and headings in order.

**Actual result:** 5 pages have no main landmark. On 18 pages the footer jumps to level 4 headings.

**Business impact:** Screen reader users cannot jump to the content.

**Evidence**

- sanitized-logs/a11y-perf-public.json

**Suggested fix:** Add a main element to these pages and use level 2 headings in the footer.

**Retesting acceptance criteria:** axe shows no landmark-one-main or heading-order findings.

**Status:** Fixed. 28 Dec 2026, live site: no findings on 20 public pages.

## Trivial

### BUG-032 — Group form keeps focus on the button after errors

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Accessibility |
| Role | Guest |
| Module | Group form |
| Page | Group Bookings |
| URL | https://www.bhumiholidays.in/group-booking |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Click Get my group quote on the empty form.

**Expected result:** Focus moves to the first field with an error, as in the quote form.

**Actual result:** Focus stays on the button, and the errors are above it.

**Business impact:** On a phone the errors may be off the screen.

**Evidence**

- [screenshots/forms/group-empty.png](screenshots/forms/group-empty.png)

**Suggested fix:** Reuse the behaviour of the quote form.

**Retesting acceptance criteria:** Focus moves to Number of travellers.

**Status:** Fixed. 28 Dec 2026, live site: focus moves to Number of travellers.

---

### BUG-033 — "Lowest fare" badge covers the travel date on the first result

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UI |
| Role | Guest, Traveller |
| Module | Flight search |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Search any route and look at the top right of the first card.

**Expected result:** The badge and the date are both readable.

**Actual result:** The badge lies on top of the date.

**Business impact:** The date cannot be read on the most attractive offer.

**Evidence**

- [screenshots/evidence/lowest-fare-covers-date.png](screenshots/evidence/lowest-fare-covers-date.png)

**Suggested fix:** Move the badge to the left, or add space in the card header.

**Retesting acceptance criteria:** The date is fully visible on the first card at all sizes.

**Status:** Fixed. 28 Dec 2026, live site: badge and date are both readable.

---

### BUG-034 — The logo cannot be read on dark backgrounds

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UI |
| Role | All |
| Module | Branding |
| Page | Footer, blue banner on Home, dark mode header |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Look at the logo in the footer.
2. Switch to dark mode and look at the header.

**Expected result:** A light version of the logo.

**Actual result:** The dark brown and black logo disappears. The words BHUMI HOLIDAYS in it cannot be read.

**Business impact:** The brand looks unfinished on every page.

**Evidence**

- [screenshots/evidence/footer-dead-items-and-logo.png](screenshots/evidence/footer-dead-items-and-logo.png)
- [screenshots/guest/dark-contact.png](screenshots/guest/dark-contact.png)

**Suggested fix:** Use a white logo on dark areas.

**Retesting acceptance criteria:** The logo text is readable in the footer and in dark mode.

**Status:** Fixed. 28 Dec 2026, live site: white logo in the footer, the blue banner and dark mode.

---

### BUG-035 — The Bank Details link hides the section heading under the header

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UI |
| Role | Guest |
| Module | Contact |
| Page | Contact |
| URL | https://www.bhumiholidays.in/contact#bank-details |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Click Bank Details in the footer.

**Expected result:** The heading "Our Bank Details" is visible.

**Actual result:** The page stops with the heading under the fixed header.

**Business impact:** Customers land in the middle of a payment section without its title.

**Evidence**

- [screenshots/guest/bank-anchor.png](screenshots/guest/bank-anchor.png)

**Suggested fix:** Add scroll-margin-top to the section, as on #services.

**Retesting acceptance criteria:** The heading is visible after the click.

**Status:** Fixed. 28 Dec 2026, live site: the heading is 50 px below the header.

---

### BUG-036 — Airport names are misspelt or outdated

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | All |
| Module | Flight search, e-ticket |
| Page | Search |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Read the default airports in the search form.
2. Compare with the Ahmedabad route pages.

**Expected result:** Sardar Vallabhbhai Patel, and Chhatrapati Shivaji Maharaj.

**Actual result:** "Sardar Vallabh Bhai Patel" and "Chatrapati Shivaji Airport". The route pages use the correct Ahmedabad spelling.

**Business impact:** These are the first words in the main tool, and they look careless.

**Evidence**

- [screenshots/responsive/search-1440.png](screenshots/responsive/search-1440.png)

**Suggested fix:** Correct the airport list.

**Retesting acceptance criteria:** Search, results, share text and tickets use the correct names.

**Status:** Fixed. 28 Dec 2026, live site: correct names in the form and in the list.

---

### BUG-037 — E-ticket text and layout mistakes

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Traveller |
| Module | E-ticket |
| Page | Ticket PDF |
| URL | https://www.bhumiholidays.in/dashboard |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Download a ticket from My Trips and read it.

**Expected result:** One clean page with correct text.

**Actual result:** "(BOM) (BOM)" and "(AMD) (AMD)"; "Ahmadabad"; "Aadhar" instead of Aadhaar; amounts without ₹; "15 kg / 7 Kg"; a second page that is empty except for a coloured bar.

**Business impact:** The most official document looks unprofessional.

**Evidence**

- Ticket PDFs downloaded in the test (not stored: they contain names)

**Suggested fix:** Correct the template and keep it on one page.

**Retesting acceptance criteria:** A new ticket has none of these mistakes.

**Status:** Fixed for new tickets. 28 Dec 2026, automated backend test: a new ticket has the official email, correct text and one page. Not created on the live site. Tickets made before the fix keep the old text.

---

### BUG-038 — The phone number is written in two ways on the same page

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Guest |
| Module | Contact |
| Page | Contact |
| URL | https://www.bhumiholidays.in/contact |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Compare the WhatsApp and Call cards with Direct Contact.

**Expected result:** One format.

**Actual result:** "+91 8980345600" on the cards and "+91 89803 45600" elsewhere.

**Business impact:** Looks careless next to payment advice that asks customers to compare the number.

**Evidence**

- [screenshots/evidence/contact-phone-formats-and-gap.png](screenshots/evidence/contact-phone-formats-and-gap.png)

**Suggested fix:** Use +91 89803 45600 everywhere.

**Retesting acceptance criteria:** Only one format is used on the site.

**Status:** Fixed. 28 Dec 2026, live site: one format.

---

### BUG-039 — "Inquiry" and "enquiry" are mixed

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | All |
| Module | Content |
| Page | Search, Contact, Privacy, Terms |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Compare the search buttons with the signup, privacy and confirmation texts.

**Expected result:** One spelling. "Enquiry" is usual in India.

**Actual result:** Search and Contact use Inquiry and Inquire. The forms, legal pages and lead numbers use enquiry.

**Business impact:** Inconsistent wording.

**Evidence**

- [screenshots/search/inquiry-modal.png](screenshots/search/inquiry-modal.png)

**Suggested fix:** Use enquiry and enquire everywhere.

**Retesting acceptance criteria:** No "inquir" is left in visible text or WhatsApp messages.

**Status:** Fixed. 28 Dec 2026, live site: no "inquiry" left on 20 pages or in WhatsApp links.

---

### BUG-040 — Capital letters are used differently in headings and buttons

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Guest |
| Module | Content |
| Page | Contact, Home, menus |
| URL | https://www.bhumiholidays.in/contact |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Compare headings and button texts across pages.

**Expected result:** One style.

**Actual result:** "Get In Touch" and "Send Us a Message" next to "Check my travel quote"; "Check my quote" in the header and "Check My Quote" in the footer and mobile menu; "Search Flights" and "Search flights".

**Business impact:** Inconsistent look.

**Evidence**

- [screenshots/responsive/contact-1440.png](screenshots/responsive/contact-1440.png)
- [screenshots/guest/mobile-menu-390.png](screenshots/guest/mobile-menu-390.png)

**Suggested fix:** Use sentence case everywhere.

**Retesting acceptance criteria:** The same action has the same text on all pages.

**Status:** Fixed. 28 Dec 2026, live site: one style on 20 pages.

---

### BUG-041 — Dates and times are written in different formats

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | All |
| Module | Flight search, route pages |
| Page | Search results |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Compare the header of the results with a card.
2. Read a route page such as Ahmedabad to Bengaluru.

**Expected result:** One format for dates and one for times.

**Actual result:** "28 Dec 2026" above "28/12/2026". Route pages use 05:05 in the table and 5:05 am in the text. Results show both "(Non stop)" and "Non-stop", and "01:40 hrs" while route pages use "1 hr 40 min".

**Business impact:** Harder to read, and 02/03 style dates can be misread.

**Evidence**

- [screenshots/search/results-1440.png](screenshots/search/results-1440.png)

**Suggested fix:** Use 28 Dec 2026, one time format, and 1 hr 40 min.

**Retesting acceptance criteria:** Cards, dialogs, share text and tickets use the same formats.

**Status:** Fixed. 28 Dec 2026, live site: 29 Dec 2026, 1 hr 25 min, Non-stop.

---

### BUG-042 — Large empty area under the contact form on desktop

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UI |
| Role | Guest |
| Module | Contact |
| Page | Contact |
| URL | https://www.bhumiholidays.in/contact |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open the page at 1280 px or wider.

**Expected result:** The form card ends after its content.

**Actual result:** About 150 px of empty white card, because it is stretched to the height of the right column.

**Business impact:** The page looks unfinished.

**Evidence**

- [screenshots/responsive/contact-1440.png](screenshots/responsive/contact-1440.png)

**Suggested fix:** Do not stretch the card, or make the message field taller.

**Retesting acceptance criteria:** No large gap at 1280 to 1920 px.

**Status:** Fixed. 28 Dec 2026, live site: gap is 33 px.

---

### BUG-043 — Signed-in users still see Sign In and Create Account in the footer

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UX |
| Role | Traveller, Agent |
| Module | Footer |
| Page | All |
| URL | https://www.bhumiholidays.in/dashboard |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Sign in and look at Quick Links in the footer.

**Expected result:** My Trips and Sign Out instead.

**Actual result:** Both guest links are still shown.

**Business impact:** Users may doubt that they are signed in.

**Evidence**

- [screenshots/traveller/coupon-removed.png](screenshots/traveller/coupon-removed.png)

**Suggested fix:** Change these links by sign-in state.

**Retesting acceptance criteria:** No guest links while signed in.

**Status:** Fixed. 28 Dec 2026, live site: shows My trips and Sign out.

---

### BUG-044 — Small layout faults on the traveller dashboard and coupon page

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UI |
| Role | Traveller |
| Module | Dashboard, Coupon page |
| Page | My Trips, Coupon |
| URL | https://www.bhumiholidays.in/dashboard |
| Browser | Chromium 131 |
| Viewport | 1594 px wide, also 320 to 1920 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Look at the profile card and the greeting on /dashboard.
2. Open /coupon-success.

**Expected result:** Aligned content, full email where there is room, and a clean ticket shape.

**Actual result:** The email is cut ("deploymentjuly202…") at all 14 sizes although the card has free space. The greeting starts about 20 px left of the content below. The coupon code is in small letters here and capitals in admin. On the coupon page, the two round cut-outs lie inside the card and confetti covers the text.

**Business impact:** Looks unpolished.

**Evidence**

- [screenshots/traveller/coupon-success.png](screenshots/traveller/coupon-success.png)
- [screenshots/responsive-traveller/dashboard-390.png](screenshots/responsive-traveller/dashboard-390.png)

**Suggested fix:** Let the email wrap, align the greeting with the content, show the code in capitals, and move the cut-outs to the card edge.

**Retesting acceptance criteria:** None of these faults at 1440 and 390 px.

**Status:** Fixed. 28 Dec 2026, live site: nothing cut at 5 sizes, content aligned, code in capitals, coupon page clean.

---

### BUG-045 — The mobile menu does not close with Escape

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Accessibility |
| Role | Guest |
| Module | Navigation |
| Page | All |
| URL | https://www.bhumiholidays.in/ |
| Browser | Chromium 131 |
| Viewport | 390x844 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open the menu and press Escape.

**Expected result:** The menu closes.

**Actual result:** It stays open.

**Business impact:** Small obstacle for keyboard users.

**Evidence**

- [screenshots/guest/mobile-menu-390.png](screenshots/guest/mobile-menu-390.png)

**Suggested fix:** Close it on Escape and return focus to the menu button.

**Retesting acceptance criteria:** Escape closes the menu.

**Status:** Fixed. 28 Dec 2026, live site: Escape closes the menu.

---

### BUG-046 — No confirmation after a lead status or note is saved

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | UX |
| Role | Admin |
| Module | Leads |
| Page | Leads |
| URL | https://www.bhumiholidays.in/admin/leads |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Change the status of a lead, or click Save notes.

**Expected result:** A short "Saved" message, as on Settings and Agent bookings.

**Actual result:** No message was found on the page after saving.

**Business impact:** Staff are not sure that the change was saved.

**Evidence**

- [screenshots/admin/lead-booked.png](screenshots/admin/lead-booked.png)

**Suggested fix:** Show the same message as the other admin pages.

**Retesting acceptance criteria:** Each save shows a message.

**Status:** Fixed. 28 Dec 2026, live site: "ENQ-10002: notes saved".

---

### BUG-047 — The leads CSV uses internal values

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Admin |
| Module | Leads |
| Page | Leads CSV |
| URL | https://www.bhumiholidays.in/admin/leads |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Click Download CSV and open the file.

**Expected result:** The same words and formats as on the screen.

**Actual result:** GROUP_BOOKING, CHECK_MY_QUOTE, 2027-01, 185000.00, and phone numbers without +.

**Business impact:** The file needs cleaning before it can be shared.

**Evidence**

- Exports compared in admin-readonly.mjs (not stored: they contain a phone number)

**Suggested fix:** Export the words shown on the screen.

**Retesting acceptance criteria:** The CSV shows "Group booking", "January 2027" and "+91…".

**Status:** Fixed. 28 Dec 2026, live site: the file uses the words shown on the screen.

---

### BUG-048 — Unclear messages after a limit or a failed save

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Traveller, Admin |
| Module | Flight inquiry, Coupons, Login |
| Page | Several |
| URL | https://www.bhumiholidays.in/search |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Send a sixth enquiry from the same number.
2. Request login codes until the hourly limit is reached.
3. Save a coupon while the connection fails.

**Expected result:** One clear message that stays visible.

**Actual result:** "Please message us on WhatsApp. You can still send them to us on WhatsApp." repeats itself. "Too many codes… try again in an hour" disappears after a few seconds and Resend OTP stays clickable. A failed coupon save always says "Check that no other coupon has this code."

**Business impact:** Users retry without knowing why it fails.

**Evidence**

- [screenshots/traveller/inquiry-sent.png](screenshots/traveller/inquiry-sent.png)

**Suggested fix:** Shorten the first text, keep the login limit message on the page with a disabled button, and separate connection errors from duplicate codes.

**Retesting acceptance criteria:** Each case shows one correct message until the user acts.

**Status:** Fixed. 28 Dec 2026, live site: the login limit stays visible with a disabled button (simulated answer). Other messages are clear.

---

### BUG-049 — Agent pages all have the same browser title

| Property | Details |
|---|---|
| Severity | Trivial |
| Priority | P4 |
| Category | Content |
| Role | Agent, Admin |
| Module | Agent area |
| Page | Agent area |
| URL | https://www.bhumiholidays.in/agent/enquiries |
| Browser | Chromium 131 |
| Viewport | 1440x900 / 1280x800 |
| Reproducibility | Always |

**Preconditions:** None.

**Steps to reproduce**

1. Open Search, My enquiries, My coupons and Profile and read the tab title.

**Expected result:** A title for each page.

**Actual result:** All four are "Agent area | Bhumi Holidays". In admin, Traveller coupons has the title "Coupons".

**Business impact:** Several open tabs cannot be told apart.

**Evidence**

- Titles recorded in discover-agent.mjs and discover-role.mjs

**Suggested fix:** Set a title for each page.

**Retesting acceptance criteria:** Each page has its own title that matches its heading.

**Status:** Fixed. 28 Dec 2026, live site: each page has its own title.
