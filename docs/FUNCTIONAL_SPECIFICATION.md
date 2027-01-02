# Functional specification: Bhumi Holidays

| | |
|---|---|
| Status | Draft for review |
| Date | 28 December 2026 |
| Describes | The code on branch `main` at commit `11dfad1`, with the UI fixes of 1 January 2027 |
| Setup and release | [README](../README.md) |

This document describes what the product does today, for every kind of user. Rules and limits were read from the code. Things that do not exist, and decisions that are still open, are listed in sections [17](#17-not-in-the-product) and [18](#18-known-limits-and-open-decisions).

## Contents

1. [Product overview](#1-product-overview)
2. [Roles and permissions](#2-roles-and-permissions)
3. [Shared rules](#3-shared-rules)
4. [Accounts and sign-in](#4-accounts-and-sign-in)
5. [Flight search](#5-flight-search)
6. [Enquiries](#6-enquiries)
7. [Public pages](#7-public-pages)
8. [Traveller area](#8-traveller-area)
9. [Agent area](#9-agent-area)
10. [Admin area](#10-admin-area)
11. [WhatsApp assistant](#11-whatsapp-assistant)
12. [Internal tools](#12-internal-tools)
13. [Emails and scheduled jobs](#13-emails-and-scheduled-jobs)
14. [Data and privacy](#14-data-and-privacy)
15. [API reference](#15-api-reference)
16. [Quality requirements and external services](#16-quality-requirements-and-external-services)
17. [Not in the product](#17-not-in-the-product)
18. [Known limits and open decisions](#18-known-limits-and-open-decisions)
19. [Where to find it in the code](#19-where-to-find-it-in-the-code)

---

## 1. Product overview

Bhumi Holidays is a travel agency in Navrangpura, Ahmedabad. The product brings in enquiries and helps a small team answer them. People finish every booking: the team confirms the fare, checks the payment and issues the ticket.

There are three separate ways to a booking.

| Way | Starts with | Record | Continues |
|---|---|---|---|
| Customer enquiry | A form on the website | Lead, `ENQ-` number | On WhatsApp or by phone |
| Agent booking | A search or rate request in the agent area | Booking request, `AGT-` number | In the agent and admin areas, and on WhatsApp |
| WhatsApp assistant | A message to the assistant's WhatsApp number | Chat session | The customer forwards a summary to the booking team |

These records are not connected. For example, an assistant chat does not create a lead.

```mermaid
flowchart TD
    A[Visitor finds a fare or has a quote] --> B[Sends a form]
    B --> C[Lead is saved, team gets an email]
    C --> D[Visitor sees ENQ number and reply time]
    D --> E[WhatsApp opens with a prepared message]
    C --> F[Admin opens the lead and answers]
    F --> G[Fare agreed, customer pays by bank or UPI]
    G --> H[Admin creates the e-ticket]
    H --> I[Customer gets it by email and sees it in My trips]
```

---

## 2. Roles and permissions

| Role | How someone gets it |
|---|---|
| Guest | Not signed in |
| Traveller | Creates an account |
| Agent | Applies for an agent account, and an admin approves it |
| Admin | Their email is in the server setting `ADMIN_EMAILS` |

| Function | Guest | Traveller | Agent | Admin |
|---|:-:|:-:|:-:|:-:|
| Search flights, send enquiries, read pages | ✓ | ✓ | ✓ | ✓ |
| Use a traveller coupon | | ✓ | ✓ | ✓ |
| My trips, own e-tickets | | ✓ | ✓ | ✓ |
| Agent prices, booking requests, agent coupons | | | ✓ | |
| Leads, agents, coupons, settings | | | | ✓ |
| Create e-tickets | | | | ✓ |

- The API checks the permission on every request. The website only decides what to show.
- Agent functions need the status Approved at that moment. Blocking an agent also stops browsers that are already signed in.
- Admin roles are matched with `ADMIN_EMAILS` when the API starts. A listed email without an account gets one. An email that was removed loses the role. An empty setting changes nothing.
- An admin email cannot apply for an agent account.
- Someone without admin rights who opens `/admin` sees the normal "Page not found".

---

## 3. Shared rules

### 3.1 Input

| Input | Rule |
|---|---|
| Phone | A 10-digit Indian mobile starting with 6 to 9, also with `0`, `91` or `+91` in front. Other countries need `+` or `00` and the country code. Spaces, dots, brackets and dashes are fine. Stored as digits with the country code |
| Name, place | Needs at least one letter, in any script |
| From and to | Must differ. "Ahmedabad" and "Ahmedabad, India" count as the same place |
| Amount | Rupees, 1 to 9,99,99,999, up to 2 decimals. `₹`, `Rs.` and commas are accepted |
| PAN | 10 characters, like `ABCDE1234F` |
| GST number | 15 characters, like `27ABCDE1234F1Z5` |

Only the format of a PAN or GST number is checked, not whether it exists.

### 3.2 Dates and times

- Travel dates, office hours and coupon dates follow Indian time, wherever the visitor is.
- The server stores times in UTC. Pages show them in Indian time.

### 3.3 Office hours and the reply promise

| Day | Hours |
|---|---|
| Monday to Friday | 9:00 to 20:00 |
| Saturday | 9:00 to 18:00 |
| Sunday | 10:00 to 16:00 |

The website tells people when the first reply comes. An admin sets the reply time (default 30 minutes) and holidays.

| Moment | What the visitor sees |
|---|---|
| Office open, with at least the reply time left before closing | "within 30 minutes" |
| Otherwise | The next opening plus the reply time, such as "by 9:30 am tomorrow" |
| No opening within 30 days | "when our office opens again" |
| Settings could not be loaded | No time is promised |

The text updates by itself while the page is open. The promise is saved with the enquiry.

### 3.4 Numbers

| Record | Format |
|---|---|
| Enquiry | `ENQ-` and 10000 plus the record's id |
| Agent booking request | `AGT-` and 10000 plus the record's id |

### 3.5 Sending something twice

Enquiries and agent requests carry a random request id. A double click, or a retry after a lost connection, saves them once and returns the same number.

---

## 4. Accounts and sign-in

There are no passwords. Everyone signs in with a 6-digit code sent by email.

### 4.1 Sign in (`/login`)

1. The person enters their email.
2. The API sends a code.
3. The person enters it. Pasting works, and only digits are kept.
4. They continue to the page that asked for the sign-in, or to their own area:

| Account | Opens |
|---|---|
| Admin | Leads, or the admin page named in one of our emails |
| Agent, any status | Agent area |
| Came through "Agent login", not an agent yet | Agent application |
| Traveller | My trips |

If the email has no account, sign-in fails with a message.

| Rule | Value |
|---|---|
| A code is valid for | 10 minutes, once |
| Wrong tries per code | 5 |
| Codes per email | 5 per hour, at least 30 seconds apart |
| Codes per visitor (internet address) | 30 in 10 minutes |
| "Send again" button | Active after 60 seconds, with a countdown |
| Sign-in lasts | 30 days |

A new code cancels the previous one.

### 4.2 Create an account (`/signup`)

| Step | Fields | Rules |
|---|---|---|
| 1. Email | Email | Valid format |
| 2. Verify | Code | As above |
| 3. Profile | First name, last name (optional), phone, company or full name | First name needs a letter. Phone needs at least 10 digits |
| 4. Billing | PAN, GST number (optional), billing address | Formats as in 3.1 |

- Someone who already has an account is signed in right after step 2. The API also refuses a second account for the same email.
- Someone who signs in with an email that has no account goes on at step 3. The email is not asked for again.
- The API creates the account only for an email that was just verified.
- New accounts get no coupon.
- After signup the traveller is signed in and sees My trips.

Applying for an agent account (9.1) also creates an account, without billing details.

### 4.3 Sign out

Signing out removes the profile, coupon and last agent search from the browser. It does not end the session on the server, which runs out after 30 days.

---

## 5. Flight search

Available on the home page, on `/search` and on every route page. No account is needed.

### 5.1 The form

| Field | Behaviour |
|---|---|
| From, To | Suggestions from 2 letters on, also for older names such as Bombay, Baroda and Vizag. Says so when nothing is found. Works with mouse, touch and keyboard (arrows, Enter, Escape). The airport must be picked from the list. A button swaps the two |
| Date | Today or later. Starts with tomorrow |
| Adults | 1 to 9 |
| Children | 0 to 9 |
| Coupon | Signed-in people only, see 8.3 |

- The form starts with Ahmedabad to Mumbai.
- From 7 travellers on, it also offers a group quote.
- Search covers one-way economy flights within India. There is no field for infants.
- The search is written into the page address, without the coupon. Refreshing or sharing the address runs it again.

### 5.2 Trips outside India

If an airport is outside India, no fares are loaded. The page shows the trip and a button that opens WhatsApp with a prepared message. No lead is saved.

### 5.3 Results

Sorted by fare per person, lowest first. Visitors can also sort by earliest departure or shortest flight. The page shows 20 flights, and 20 more with each "Show more". Each card shows:

- airline and flight numbers;
- airports, times, duration and stops, with "+1 day" when the flight lands on the next day;
- the fare per adult, and the total for everyone from two travellers on;
- the old fare and the saving, when a coupon applies;
- "Lowest fare" on the cheapest result;
- a note when the flight uses a nearby airport, such as Navi Mumbai instead of Mumbai.

The number of seats left is not shown. The supplier repeats the number of travellers searched for, so it was not true.

**Filters:** airline, free text, stops, lowest and highest fare per person. Fare filters use the fare before the coupon. On phones they open with a button.

**Messages:**

| Situation | What the page shows |
|---|---|
| Still searching | "Looking for flights" with a plane on its way between the two cities, and after 8 seconds a way to ask the team |
| No flights | "No flights found", the day before and after as buttons, and "Ask us to find a flight", which saves a lead |
| Filters hide everything | "No flights match your filters", with a button to clear them |
| Supplier does not answer | A plain message, "Try again", and "Ask us to find a flight" |
| Coupon not accepted | The fares without it, with a note that says why, and a WhatsApp link |
| Nothing searched yet | The eight non-stop routes from Ahmedabad on a map and in a list, and what people ask before they book |
| Sign-in ran out | The fares without the coupon, and a link to sign in again |

### 5.4 Actions on a result

| Button | Who | Result |
|---|---|---|
| Enquire | Everyone | Opens the flight enquiry, see 6.2 |
| Share | Everyone | Phones open their share menu. Computers copy the text. The coupon is never included |
| Get ticket | Admin | Opens the ticket form, see 10.7 |

---

## 6. Enquiries

Every form saves a lead **before** WhatsApp is offered, so nothing is lost if the visitor stops there.

### 6.1 Forms

| Form | Page | Lead source |
|---|---|---|
| Trip enquiry | Home page | Homepage |
| Trip enquiry | `/check-my-quote` | Check my quote |
| The same, opened from a package page | `/check-my-quote?package=…` | Package page |
| Flight enquiry | A search result | Flight enquiry |
| Group quote | `/group-booking` | Group booking |
| Contact form | `/contact` | Contact page |

### 6.2 Fields

**Trip enquiry, two steps**

| Step | Field | Rule |
|---|---|---|
| 1 | "I have a quote" or "I need a price" | Two tabs. The form starts with "I have a quote" |
| 1 | From, destination | Required, different. Airport suggestions as in the flight search, or any typed place. From starts with Ahmedabad |
| 1 | Use my location | Fills From with the nearest Indian city that has an airport. The browser asks first. If it was allowed before, this happens when the page opens. The position stays in the browser |
| 1 | Departure date | Required, up to a year ahead, unless "I do not know my dates yet" is ticked. The lead saves the month, and the exact dates in its details |
| 1 | Return date | Optional |
| 1 | Quoted price | Optional, only under "I have a quote" |
| 1 | Travellers (1 to 999), budget for everyone | Optional, only under "I need a price" |
| 1 | Check trains too | Shown only while train messages are on, see 10.6 |
| 2 | Name, WhatsApp number | Required. Filled in for signed-in people |
| 2 | Permission to contact | Must be ticked |

On the home page, "Check my quote" in the first screen opens the tab "I have a quote", and "Tell us the trip" opens "I need a price". Beside the form stands what the visitor gets: one list for each tab, then the reply time of this moment and our phone number.

An address that names a part of a page, such as `/#enquiry`, opens at that part, also after a reload. After a reload further down the page, the visitor stays there.

**Flight enquiry:** one name and one WhatsApp number, next to the flight and its total fare. The names of the travellers are asked for in the chat, after the fare is agreed. The email of a signed-in customer is saved with the lead. "Send, and copy the message" saves the lead too. The same form without a flight asks the team to find one.

**Group quote:** occasion (must be chosen), travellers (2 to 999), from, to, departure date, return date or one way, name, mobile, notes. From and to have airport suggestions and take any typed place, and From has "Use my location", as in the trip enquiry. Departure and return share one calendar. Notes can be typed or spoken in English, Hindi or Gujarati: the browser turns the speech into text, and the recording does not reach our server. Browsers that cannot do this show no Speak button.

**Contact form:** name, email, phone, subject (optional), message.

The flight, group and contact forms have no tick box. They show how the details are used next to the Send button. The text a visitor saw is saved with the lead, together with the time.

### 6.3 After sending

| Result | What the visitor sees |
|---|---|
| Saved | The enquiry number, when we reply, and "Open WhatsApp" with a prepared message. With a quote, also a request to attach it in the chat |
| Refused, with something to correct | The reason, and a way back to the form with everything still filled in |
| Not saved, for another reason | "Try saving again". WhatsApp still works, without a number |

PAN, GST number and address are never put into a WhatsApp message.

### 6.4 Protection

| Rule | Value |
|---|---|
| Enquiries per phone number | 5 per hour |
| Enquiries per visitor | 20 in 10 minutes |
| Automated senders | A hidden field that people do not see. If it is filled in, the enquiry is refused |

---

## 7. Public pages

| Page | Address | Purpose |
|---|---|---|
| Home | `/` | Trip enquiry, flight search, popular routes, services, how it works |
| Search | `/search` | Section 5 |
| Check my quote | `/check-my-quote` | What we look at in a quote, and the trip enquiry |
| Group booking | `/group-booking` | Steps, tips and the group form |
| Routes | `/flights/ahmedabad-to-<city>` | Mumbai, Delhi, Bengaluru, Goa, Hyderabad, Pune, Kolkata and Chennai |
| Packages | `/packages/<name>` | See 7.2 |
| How payment works | `/how-payment-works` | Six steps from request to ticket, safety checks, questions |
| Contact | `/contact` | Ways to reach us, hours, contact form, bank details, questions |
| About | `/about` | Business details, hours, services, payment advice |
| Privacy, terms | `/privacy`, `/terms` | Legal texts |
| Not found | any other address | Answers with status 404 |

### 7.1 Route pages

A search form for that route, flight time, distance, non-stop airlines, a table of departures and airport advice. The departure tables are a sample from one search. The page gives its date and asks people to use the live search.

### 7.2 Packages

A package page shows price, itinerary, hotels, what is included, visa, taxes and cancellation terms. Its button leads to the quote check with the destination filled in.

No package is published at the moment. Vietnam exists as an empty draft. A package goes live by filling in every field in `packages.js` and switching it on. The build stops if a field is empty.

### 7.3 Contact and bank details

The page lists the official accounts, both in the name BHUMI HOLIDAYS, with copy buttons. Other pages link to it as the only place to check an account.

### 7.4 On every page

- Menu with the phone number and "Open now" or "Closed now", footer, and a light or dark mode that is remembered. The switch is in the footer.
- A WhatsApp button with three topics: domestic flights, international flights and general. It hides when it would cover a link, a button or a field. It is not shown in the agent and admin areas.
- "Agent login" in the footer.

The owner, founding year, GST number, registrations and customer reviews appear on the home and About pages once they are filled in. They are empty now.

---

## 8. Traveller area

### 8.1 My trips (`/dashboard`)

- Lists the e-tickets created for the account's email address.
- Shows the next trip with a countdown ("Today", "Tomorrow", "In 5 days"), date, times, flight and PNR. It stays on top until 6 hours after the planned departure, in case the flight is late.
- Lists other upcoming trips, past trips, and older tickets without a saved travel date.
- Shows a ticket once, even if it was created twice.
- Lets the traveller download the PDF, or ask for help on WhatsApp.
- Shows the profile, a link to the search, and the coupon if there is one. The profile cannot be edited.

Travellers do not see their enquiries or an enquiry status here.

### 8.2 Check-in reminder

| Time before departure | What the page shows |
|---|---|
| More than 48 hours | When web check-in opens, and a calendar reminder to save |
| 48 hours to 1 hour | "Time to check in", with a link to the airline |
| Less than 1 hour | Go to the airline's counter |

Links exist for IndiGo, Air India, Air India Express, SpiceJet, Akasa Air and Star Air.

### 8.3 Traveller coupons

| Rule | Behaviour |
|---|---|
| Who | Signed-in people. Guests are not told about coupons |
| Personal coupon | Works on the website only for its owner. A customer can have one. The website asks the server for it at each visit, so one that was deleted or given to someone else disappears |
| Other coupons | Work for everyone who is signed in |
| Where | Fares within India |
| Applied | A personal coupon by itself, until it is removed. Any other code after it was checked |

**Types**

| Name in the admin area | Discount |
|---|---|
| Percentage off, up to a maximum | A percentage, if the adult fare reaches a minimum |
| Rupees off per person, by fare | A fixed amount for each fare range |
| Percentage off, minus a convenience fee | As the first type, less a fee. Never below zero |

- Infants get no discount. Prices are rounded up to full rupees.
- The maximum saving counts once for the whole booking in the total, and once per person in the fare per person. See 18.1.
- `/coupon-success` shows a personal coupon, but no page links to it any more.

---

## 9. Agent area

For travel agencies, at `/agent`. Search engines are told not to list it.

### 9.1 Application (`/agent/apply`)

1. The applicant proves their email with a code. Signed-in people skip this.
2. They enter agency name, contact person, mobile, city, and a GST number or PAN.
3. The team gets an email, and the application waits for a decision.

A visitor can apply at most 10 times per hour.

```mermaid
stateDiagram-v2
    [*] --> Pending: applies
    Pending --> Approved: approve
    Pending --> Rejected: reject
    Rejected --> Pending: applies again
    Rejected --> Approved: approve
    Pending --> Blocked: block
    Approved --> Blocked: block
    Rejected --> Blocked: block
    Blocked --> Approved: unblock, if approved before
    Blocked --> Pending: unblock, if never approved
```

| Status | What the agent sees |
|---|---|
| Pending | The application is being checked |
| Approved | The agent area |
| Rejected | A short message, and they can apply again |
| Blocked | A short message |

### 9.2 Pages

| Page | Contents |
|---|---|
| Search | Flight search, active coupon, last 5 requests, rate requests |
| My requests | All requests, 20 per page. Search by number, passenger or city, and filter by status, in the newest 200 |
| My coupons | Coupons with terms and uses left |
| Profile | Agency details, to read only. The PAN is mostly hidden |

### 9.3 Search at agent prices

- Same airports, dates and passenger limits as the public search. Flights within India only.
- The best coupon is applied automatically. The card shows the normal price, the discount and the agent price for the whole booking, or why there is no discount.
- Results are sorted by agent price, departure or duration. Filters: airline and stops.
- Prices hold for 30 minutes (an admin can change this). The page counts down. After that the buttons are locked, and the agent has to search again.
- The last search is remembered in the browser until sign-out.

### 9.4 Send a booking request

1. The agent chooses "Request this fare".
2. A dialog shows the flight and price, and asks for the full name of every passenger.
3. The request is saved with its number, and one use of the coupon is reserved.
4. WhatsApp can be opened with a prepared message.

The price always comes from the search the API remembered, never from the browser. If the fare is too old, or its discount is gone, nothing is saved and the search runs again.

### 9.5 Ask for a rate

For hotels, holiday packages and flights outside India. The form opens in a window over the page. The agent enters the service, the city (for a flight: from and to), the number of travellers (1 to 999), and the dates and wishes. Cities come from the same search as airports; a place without an airport can be typed. Cities abroad are saved with their country. The dates and wishes can also be spoken, see 6.2. What was typed is still there when the window is closed and opened again. The request has no price until an admin enters one.

### 9.6 Status of a request

```mermaid
stateDiagram-v2
    [*] --> Sent
    Sent --> Confirmed: admin confirms the price
    Sent --> Issued: admin issues it
    Confirmed --> Issued: admin issues it
    Sent --> Cancelled: agent or admin
    Confirmed --> Cancelled: admin
    Sent --> Expired: not answered in time
    Expired --> Confirmed: admin confirms
    Expired --> Issued: admin issues it
    Expired --> Cancelled: admin
    Issued --> [*]
    Cancelled --> [*]
```

| Status | Agent sees | Coupon |
|---|---|---|
| Sent | "Waiting for us", with the time by which we answer | Reserved |
| Confirmed | "Fare confirmed", and how to pay | Reserved |
| Issued | PNR or booking code, and the ticket if one was added | Used |
| Cancelled | "Cancelled" | Free again |
| Expired | "Expired" | Free again |

- Only Sent requests expire, after 24 hours (an admin can change this). These are clock hours, not office hours.
- The website offers "Cancel request" only while a request is Sent. After that, the agent has to ask the team.
- If a price changed, the agent also sees the earlier prices.
- Agents get no email about a status change.

### 9.7 How agent discounts work

- A coupon belongs to one agent or one group, and to flights, hotels or packages.
- It takes off a percentage, an amount per booking, or an amount per passenger.
- It can have a largest discount, a smallest booking value, a total limit and a limit per agent.
- The coupon that saves the most is used. If two save the same, the one that ends first. One coupon per booking.
- The discount never passes the limit for the service: 5% for flights and hotels and 10% for packages, unless an admin changed it.
- Discounts are rounded down to full rupees. Infants get none.
- Reserved and used requests both count towards the limits.

---

## 10. Admin area

At `/admin`, with six tabs. Leads and agent bookings refresh every minute.

### 10.1 Leads

**List:** newest first or longest wait first, 25 per page. New leads that arrive while the page is open wait behind a button. Filter by status or by quote, and search by name, phone or `ENQ` number.

**Open lead:** customer, trip, details, source, the promised reply time, and an earlier enquiry from the same number. A new lead shows how long it has waited in office time. From 20 minutes on, it is marked red.

| Action | Behaviour |
|---|---|
| Change status | New, Contacted, Quoted, Booked or Lost, in any order. The first change to Contacted saves the time. A change can be undone for 8 seconds |
| Notes | Up to 4,000 characters. Saved when leaving the field |
| WhatsApp, call, email | Opens the app. WhatsApp has a greeting with the enquiry number. The page then offers "Mark as contacted" |
| Billing details | PAN, GST number and address from the customer account with the same email |
| Download CSV | The filtered list, up to 10,000 rows. Text that Excel could run as a formula is made harmless |
| Delete | After a second question. Cannot be undone |

### 10.2 Agents

The list shows every application with contact details and totals: issued bookings, discounts and profit. An application offers only the decisions its status allows (9.1). Each needs a second click.

- Approving or rejecting sends the agent an email. Blocking does not.
- After approving, the admin can go straight to a new coupon for that agent.
- Buttons in the application email only open the page. Nothing is decided before the admin signs in and confirms.

### 10.3 Agent bookings

25 per page, with a status filter and a search by `AGT` number.

| Action | Rules |
|---|---|
| Confirm fare, or enter a price | Same price: only the status changes. New price: the discount is worked out again, and the old price stays in the history |
| Mark issued | Needs a price, and a PNR for flights. Several PNRs are separated by commas. The supplier's cost and a PDF ticket are optional |
| Change an issued booking | PNR, ticket and cost only |
| Cancel | Any request that is not issued |

- With a cost, the profit is shown. If it is below the minimum profit, the admin has to confirm once more.
- If an expired request's coupon was used up meanwhile, the admin can confirm without the discount.
- A ticket must be a PDF of up to 5 MB. A new one replaces the old one.

### 10.4 Agent coupons and groups

- A coupon has a code of 3 to 40 letters, numbers, `-` or `_`, and the terms from 9.7. No other coupon may have the same code.
- A coupon cannot be edited. It can be stopped and started again. Requests that already reserved it keep their discount.
- The form states the limit for the service. The list marks coupons whose percentage is above it.
- Groups let several approved agents share one coupon.

### 10.5 Traveller coupons

Create, change, search and delete the coupons from 8.3. The code has 3 to 40 characters without spaces and is not case sensitive. An email makes it a personal coupon. That customer needs an account and must not have another coupon.

### 10.6 Settings

**Website**

| Setting | Range | Default |
|---|---|---|
| Reply time | 5 to 240 minutes | 30 |
| Holidays | Up to 100 days | none |
| Train messages | On or off | Off |

Train messages add a promise on the home page, a service, and a tick box in the trip enquiry. They do not add a train search.

**Agents**

| Setting | Range | Default |
|---|---|---|
| Most % off: flights, hotels, packages | 0 to 100. 0 switches discounts off | 5, 5, 10 |
| Least profit | Rupees, or empty | empty |
| Fare holds | 5 to 240 minutes | 30 |
| We answer in | 1 to 168 hours | 24 |

Changes work at once.

### 10.7 Create an e-ticket

Admins find a flight in the public search and choose "Get ticket".

| Field | Rule |
|---|---|
| Passenger names | One per traveller. An empty name is printed as "Passenger 1" |
| PNR | Required. Made in the airline or supplier system, not here |
| Email | Required. The ticket appears in the My trips of the account with this email |
| Price per person, discount per person | Filled in from the search, can be changed |
| Show prices on the ticket | On or off |

"Create and download" makes the PDF. "Create and email" makes it and sends it to the customer. Both save it. The PDF shows business details, flight, times, PNR, passengers, 15 kg check-in and 7 kg cabin baggage, prices if chosen, and fixed travel advice. An arrival after midnight gets the next day's date.

---

## 11. WhatsApp assistant

An assistant that chats with customers on WhatsApp, finds flights and collects the details for a booking. It never books, takes payment or promises a seat.

### 11.1 Conversation

```mermaid
flowchart LR
    A[Search flights] --> B[Choose a Flight ID]
    B --> C[Number of passengers]
    C --> D[Name and email of each passenger]
    D --> E[Summary]
    E --> F[Customer forwards it to the booking team]
```

1. The customer writes in their own words, such as "Delhi to Goa tomorrow". If the route or date is missing, the assistant asks.
2. It shows up to 5 of the cheapest flights, each with a Flight ID starting at 101.
3. The customer picks one, for example "101" or "the IndiGo one".
4. The assistant asks for the number of passengers, unless the customer already gave it.
5. It asks for the full name and email of each passenger. Details can come in several messages. One email is used for everyone.
6. It writes a summary and asks the customer to forward it to the booking team's number.

### 11.2 Rules

| Rule | Value |
|---|---|
| Flights | One way, economy, up to 330 days ahead |
| Passengers | 1 to 9 in total, at least 1 adult, no more infants than adults |
| Quoted fares are valid for | 30 minutes, then it searches again |
| Different number of passengers | It searches again, never reuses the old price |
| Coupon | Used only if the customer gives a code that exists |
| Remembered | The last 8 messages, and the booking details separately |

- Fares, times and airlines come only from the search, never from the language model.
- `reset`, `restart`, `start over` or `clear` begins a new chat.
- Pictures, voice messages and files get a request to type instead.
- If the search or the model fails, the customer gets a short apology.
- The same message delivered twice is answered once. Messages from one customer are answered one after the other.

### 11.3 Language model

The setting `LLM_PROVIDER` chooses the model: our own hosted one (default), Groq, Gemini, or one on the same computer. Technical details are in the assistant's [README](../src/main/java/com/test/coupen/ai/README.md).

---

## 12. Internal tools

Pages for the team, outside the website's menu. Search engines are told not to list them.

| Tool | What it does | State |
|---|---|---|
| Quote tool | Searches flights, builds quote texts and links to other booking sites, and has a ticket form | The search works. The ticket form needs an admin sign-in, which this page does not have |
| Older search tool | An older search page with links to Cleartrip | Kept for reference |
| Passport scanner | Reads a passport photo or PDF in the browser and fills in the details | Set to a developer's computer, so it does not work on the live site |
| Gift voucher balance | Checks the balances of many vouchers from an Excel file | Only as a local page, see 12.2 |
| Flight offers | Keeps a list of discount formulas from other booking sites | API and older local pages. The website does not use it |

### 12.1 Passport scanner

- The picture stays in the browser. Only the recognised text is sent, and it is not stored.
- The result is **Verified** (all check digits are right), **Partial** (something must be checked by hand) or **Failed** (no code lines found).
- It warns about contradictions, such as different passport numbers, a future birth date or an unusual validity.

### 12.2 Gift voucher balance

1. Upload an `.xlsx` file with the voucher number in column A and the PIN in column B. A template is available.
2. A background job checks each voucher on the provider's website, one job at a time.
3. The page shows progress and results, which can be exported.

Up to 200 vouchers and 1 MB per file. Results are kept for 30 minutes. PINs are never shown or stored, and numbers are partly hidden. If the provider blocks the check, the job stops and the rest is marked "Not processed". A failure is never shown as a balance of zero.

### 12.3 Flight offers

An offer has a name, order, active switch and one of five formula types: percentage, base fee plus percentage, fixed plus percentage, fixed from a threshold, and percentage with a fixed fee. Anyone can read the list. Only admins can change it.

---

## 13. Emails and scheduled jobs

| Email | To | When |
|---|---|---|
| Sign-in code | The person | Each time a code is asked for |
| New lead | `LEAD_ALERT_EMAILS` | An enquiry was saved |
| New agent application | `AGENT_APPROVAL_EMAILS` | An application was saved |
| Application approved or not approved | The applicant | An admin decided |
| E-ticket with PDF | The address in the ticket form | An admin chose "Email" |

- All emails except the ticket are sent in the background. If one fails, the enquiry or application is still saved, and the failure is only written to the server's log.
- The product sends no WhatsApp messages by itself, except the assistant's replies. On the website, the person always presses Send.

| Job | When | What it does |
|---|---|---|
| Delete old data | 03:30 every night, Indian time | See 14.2 |
| Expire agent requests | Whenever requests or coupons are read | Marks unanswered requests as expired and frees their coupons |
| Remove old agent searches | At each agent search | Deletes remembered fares that ran out more than a day ago |

---

## 14. Data and privacy

### 14.1 What is stored

| Data | Table |
|---|---|
| Accounts with billing details | `users_bhumi` |
| Sign-in codes and sessions | `otp_store`, `login_sessions` |
| Leads | `leads` |
| E-tickets with the PDF | `tickets` |
| Traveller coupons, flight offers | coupon and range tables, `flight_offers` |
| Website and agent settings | `site_settings`, `agency_settings` |
| Agents and groups | `agents`, `agent_groups` |
| Agent coupons, bookings, price history, tickets, remembered fares | `agent_coupons`, `agent_enquiries`, `agent_price_changes`, `agent_tickets`, `agent_searches` |
| Assistant chats and booking details | `whatsapp_booking_session` and the chat memory table |

The browser stores the sign-in, profile, coupon choice, dark mode and last agent search. There are no advertising or analytics cookies.

### 14.2 How long

| Data | Kept |
|---|---|
| Leads that did not become a booking | 12 months |
| Agent applications that were never approved | 12 months. Blocked agents are kept |
| Accounts, bookings, tickets | No automatic deletion |
| Assistant chats and booking details | No automatic deletion |

An admin can delete a single lead at once. Other requests to see, correct or delete personal data are handled by hand.

---

## 15. API reference

Requests and answers are JSON unless noted. Signed-in requests send `Authorization: Bearer <token>`.

### 15.1 Endpoints

**Accounts**

| Method and path | Access | Purpose |
|---|---|---|
| `POST /auth/send-otp` | Public | Send a sign-in code |
| `POST /auth/verify-otp` | Public | Check the code, returns the token |
| `POST /auth/signup` | Token for the same email | Create the account |
| `GET /user/profile`, `GET /user/coupon` | Signed in | Own profile, own coupon |

**Search, enquiries, settings**

| Method and path | Access | Purpose |
|---|---|---|
| `GET /search/{text}` | Public | Airport suggestions |
| `GET /find/{from}/{to}/{date}/{adults}/{children}/{infants}/{coupon}` | Public. A coupon needs a sign-in | Fares. `null` means no coupon |
| `POST /leads` | Public | Save an enquiry |
| `GET /site-settings` | Public | Reply time, holidays, train messages |
| `GET /coupen/validate?code=` | Signed in | Whether this person can use a code |

**Tickets**

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/ticket/user` | Signed in | Own tickets |
| `GET /api/ticket/{id}/pdf` | Owner | Download a ticket |
| `POST /api/ticket/download`, `POST /api/ticket/email` | Admin | Create a ticket |

**Agents**

| Method and path | Access | Purpose |
|---|---|---|
| `POST /agent/apply`, `GET /agent/me` | Signed in | Apply, own status |
| `POST /agent/flights/search` | Approved agent | Fares with agent prices |
| `GET /agent/coupons` | Approved agent | Own coupons |
| `GET /agent/enquiries`, `POST /agent/enquiries` | Approved agent | List, send a request |
| `POST /agent/enquiries/{id}/cancel` | Owner | Cancel a request |
| `GET /agent/enquiries/{id}/ticket` | Owner | Ticket of an issued booking (PDF) |

**Admin**

| Method and path | Purpose |
|---|---|
| `GET /admin/me` | Check admin access |
| `GET /admin/leads`, `PUT`, `DELETE /admin/leads/{id}` | List, change, delete leads |
| `GET /admin/leads/{id}/billing`, `GET /admin/leads/export` | Billing details, CSV |
| `PUT /admin/settings` | Website settings |
| `GET /admin/agents`, `GET`, `PUT /admin/agents/{id}` | List, read, decide |
| `GET`, `POST /admin/agent-groups`, `PUT /admin/agent-groups/{id}` | Groups |
| `GET`, `POST /admin/agent-coupons`, `PUT /admin/agent-coupons/{id}` | Agent coupons, stop or start |
| `GET /admin/agent-enquiries` | Agent bookings |
| `PUT /admin/agent-enquiries/{id}/confirm`, `/issue`, `/cancel` | Change a booking |
| `POST`, `GET /admin/agent-enquiries/{id}/ticket` | Upload or read the PDF |
| `GET /admin/agent-totals` | Totals per agent |
| `GET`, `PUT /admin/agency-settings` | Agent settings |
| `GET`, `POST /coupen`, `GET`, `PUT`, `DELETE /coupen/{id}` | Traveller coupons |

**Tools and WhatsApp**

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/flight-offers`, `/active`, `/{id}` | Public | Read offers |
| `POST /api/flight-offers`, `PUT`, `DELETE /{id}`, `PATCH /{id}/toggle` | Admin | Change offers |
| `POST /api/passport/parse` | No sign-in | Read passport text |
| `POST /api/gift-vouchers/balance/jobs`, `GET …/jobs/{id}`, `GET …/jobs/{id}/export`, `GET …/template` | No sign-in | Gift voucher tool |
| `GET`, `POST /webhook/test` | Meta | Register the webhook, receive messages |
| `GET /increment/{value}` | No sign-in | Demo counter, not used |

### 15.2 Errors

Most errors look like `{"error": "text for the user"}`. Sign-in endpoints answer `{"success": false, "message": "…"}`, and `retryAfterSeconds` when a limit was reached.

| Status | Meaning |
|---|---|
| 400 | Something in the request is missing or wrong |
| 401 | Not signed in, or the sign-in ran out |
| 403 | Not an admin, or not an approved agent |
| 404 | Does not exist, or belongs to someone else |
| 409 | The situation changed. `code` says what to do: `SEARCH_AGAIN`, `COUPON_GONE`, `LOW_PROFIT` or `NOT_ALLOWED` |
| 413 | File or message too large |
| 422 | Passport text without readable code lines |
| 429 | Too many requests |

---

## 16. Quality requirements and external services

### 16.1 Requirements the product is built for

| Area | Requirement |
|---|---|
| Security | Tokens are stored only as a hash. Someone else's ticket or booking gets the same answer as one that does not exist. Prices and discounts are worked out on the server |
| Speed | Flight supplier: up to 20 seconds per step. Website requests: 30 seconds, enquiries 15, coupon check and settings 10 |
| Accessibility | Works with the keyboard, labels on all fields, focus moves to the first mistake, dialogs keep the focus |
| Devices | Phones from 360 pixels wide up to large screens, light and dark mode, Chromium, Firefox and Safari's engine |
| Search engines | Each public page is delivered as finished HTML with its own title, description and structured data. Account, agent and admin pages are kept out of search results |
| Language | English. Names and places can be in any script |
| Failures | If the settings, suggestions or coupon check fail, the page still works. An enquiry can always be sent by WhatsApp |

### 16.2 External services

| Service | Used for | If it fails |
|---|---|---|
| Flipkart Travel | Fares | Search shows an error. Enquiries still work |
| Cleartrip | Airport suggestions | No suggestions, so no new airport can be chosen |
| WhatsApp Cloud API | Assistant | The assistant does not answer. WhatsApp links on the website still work |
| Language model | Assistant | The customer gets a short apology |
| Mail server | Codes, alerts, tickets | Nobody can sign in. Leads are still saved |
| Vercel | Website | Website not reachable |
| Google Fonts | Fonts | Plain fonts |

The flight and airport services have no contract or official interface behind them. They can change or stop without notice.

---

## 17. Not in the product

- Online payment, wallet, refunds and invoices. Invoices are written outside the product.
- Automatic booking with an airline, seat or fare holds, seat and meal choice.
- Return, multi-city, business class and infant search on the website.
- Live search for hotels, packages, trains and international flights.
- Quotes as a record. "Quoted" is only a lead status.
- Giving a lead to a team member or an agent.
- Enquiry status for customers, or cancelling an enquiry on the website.
- Editing a profile or deleting an account on the website.
- Reports, apart from the CSV and the totals per agent.
- Different admin rights. Every admin can do everything.

---

## 18. Known limits and open decisions

### 18.1 Known limits

| # | Limit | Effect |
|---|---|---|
| 1 | With a percentage coupon, the maximum saving counts once in the total, but per person in the fare per person | For several travellers, the two prices do not match once the maximum is reached |
| 2 | A coupon by fare range leaves out the exact first and last fare of a range | A fare exactly on the edge gets no discount |
| 3 | The API accepts "include company details" for a ticket but ignores it | The details are always printed. The form no longer asks |
| 4 | An error is only logged when an email fails | The team may not notice a missing alert. The lead is in the admin area |
| 5 | Registering the webhook with Meta always fails, because the check is switched off in the code | A new registration needs a code change. Messages on the existing one still arrive |
| 6 | The passport scanner calls a developer's computer | It does not work on the live site |
| 7 | Limits per visitor are kept in memory | They start again after a restart |
| 8 | Kafka, Drools and MySQL libraries are included but not used | Larger program |

### 18.2 Decisions for the business

| # | Question | Today |
|---|---|---|
| 1 | Should the maximum saving of a traveller coupon count per booking or per person? | Both, see limit 1 |
| 2 | Is 2 the right minimum for a group? | The website no longer names a number. The form accepts 2, and the flight search suggests a group quote from 7 |
| 3 | May one search have 18 travellers? | Up to 9 adults and 9 children. Airlines often allow 9 per booking |
| 4 | Is every ticket non-refundable? | The PDF says so. The terms say it depends on the fare |
| 5 | Is "3 hours before departure" right for domestic flights? | Printed on every ticket |
| 6 | Is baggage always 15 kg and 7 kg? | Printed on every ticket |
| 7 | May a request be issued without confirming the fare first? | Yes |
| 8 | May one business have two agent accounts? | Yes, without a warning |
| 9 | Should the 24 hours for agent requests count only office hours? | They count every hour |
| 10 | Should agents get an email when a request changes? | They do not |
| 11 | How long should assistant chats be kept? | No limit is set, and the privacy policy does not give one |
| 12 | Which company runs the assistant's language model? | The privacy policy names OpenAI. The code offers our own hosted model, Groq, Gemini or a local one |
| 13 | Should the coupon page `/coupon-success` stay? | It works, but no page links to it |

---

## 19. Where to find it in the code

API paths start at `src/main/java/com/test/coupen/`, website paths at `frontend/bhumi-holiday/src/`.

| Topic | API | Website |
|---|---|---|
| Sign-in, accounts | `service/AuthService`, `service/LoginSessionService` | `pages/Login`, `pages/Signup`, `store/AuthContext` |
| Admin access | `service/AdminAccessService`, `service/AdminRoleSync` | `pages/admin/AdminArea` |
| Flight search | `service/FlightService`, `service/FlightSearchValidator`, `service/FlipkartFlightApiClient` | `components/FlightSearchWidget`, `pages/FlightSearch`, `utils/flightUtils` |
| Traveller coupons | `service/CoupenService`, `service/FlightService` | `components/CouponField`, `pages/admin/AdminCoupons` |
| Enquiries | `service/LeadService`, `service/PhoneNumberParser` | `components/EnquiryForm`, `utils/useSaveLead`, `utils/enquiry` |
| Reply promise | `service/SiteSettingsService` | `utils/officeHours`, `store/SiteSettingsContext` |
| Tickets | `resources/TicketController`, `service/PdfGeneratorService`, `service/EmailService` | `components/TicketModal`, `components/MyTrips`, `utils/tripUtils` |
| Agents | `agency/` | `pages/agent/`, `pages/admin/AdminAgent*` |
| Assistant | `ai/`, `whatsapp/` | none |
| Tools | `service/giftvoucher/`, `service/passport/`, `service/FlightOfferService` | `public/`, `frontend/*.html` |
| Old data | `service/OldDataCleaner` | `pages/PrivacyPage` |
| Search engines | none | `utils/pageMeta`, `scripts/prerender.mjs` |
