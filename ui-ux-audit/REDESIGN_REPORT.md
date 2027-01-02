# Bhumi Holidays: redesign report

2 January 2027. Direction: "The second opinion", with the fare list of direction 2 and the office status of direction 3.

## 1. Where it stands

- Every public, traveller, agent and admin page has the new design. The internal tools were left out, because none was approved.
- Of the 116 audit issues, **79 are fixed, 12 partly, and 25 are open**. Most open ones need your decision, a server change or material from you.
- Every recorded flow still works as before, with the same requests to the server and the same WhatsApp messages. The intended differences are in section 3.
- Nothing is committed or deployed. The server code was not touched.

| | Before | After |
|---|---|---|
| Main script | 579 KB | 401 KB |
| Main stylesheet | 79 KB | 39 KB |
| 25 leads on a computer | 10,167 px | 2,102 px |
| 25 leads on a phone | 12,588 px | 3,279 px |
| Hallmark, 12 pages: design errors | 9 | 0 |
| Hallmark, 12 pages: habits to avoid | 80 | 35 |

The contact page and My trips are longer on phones than before, because the text is larger.

## 2. Design system

[DESIGNSYSTEM.md](../frontend/bhumi-holiday/DESIGNSYSTEM.md) has the rules, colours, type, parts and states. Colours, fonts and corners are all in [tokens.css](../frontend/bhumi-holiday/src/tokens.css).

## 3. Behaviour that changed

Please read this list before you go live. Everything else behaves as before.

| Where | Now |
|---|---|
| Sign-up | Someone with an account is signed in right after the code. Before, they were refused at the last step |
| Sign-in | A right code without an account leads on to sign-up. Before, it showed an error |
| Flight enquiry | "Send, and copy the message" saves the lead. Before, copying saved nothing |
| No flights, or a failed search | "Ask us to find a flight" saves a lead with the source "Flight enquiry" and no fare |
| Filter "3+ stops" | Also finds more than 3 |
| My trips | A trip stays on top until 6 hours after the planned departure |
| Agent search | The buttons lock when the prices expire. The server refused them before too |
| E-ticket form | Starts without your name and email. Warns about empty names |
| Admin, leads | One lead open at a time. New leads wait behind a button. "Undo" sends the old status again. The time of first contact stays |
| Admin, tabs | Three more small requests a minute, for the counts |
| Homepage heading | "Send us your quote before you pay". It was "Planning a holiday? Send us your quote before you pay." |
| Dark mode | The switch moved to the footer |

Page titles, descriptions, structured data, the sitemap and robots.txt are identical on all 23 static pages. Only the homepage heading above differs.

## 4. Before and after

One picture for each page, on a computer and a phone. Made-up data.

- [Home](redesign/home.jpg)
- [Check my quote](redesign/check-my-quote.jpg)
- [Search](redesign/search.jpg)
- [Search results](redesign/search-results.jpg)
- [No flights](redesign/no-flights.jpg)
- [Group booking](redesign/group-booking.jpg)
- [Route page](redesign/route-page.jpg)
- [About](redesign/about.jpg)
- [How payment works](redesign/how-payment-works.jpg)
- [Contact](redesign/contact.jpg)
- [Bank details](redesign/bank-details.jpg)
- [Privacy](redesign/privacy.jpg)
- [Not found](redesign/not-found.jpg)
- [Login](redesign/login.jpg)
- [Signup](redesign/signup.jpg)
- [Agent apply](redesign/agent-apply.jpg)
- [My trips](redesign/my-trips.jpg)
- [Coupon](redesign/coupon.jpg)
- [Agent search](redesign/agent-search.jpg)
- [Agent requests](redesign/agent-requests.jpg)
- [Agent coupons](redesign/agent-coupons.jpg)
- [Admin leads](redesign/admin-leads.jpg)
- [Admin agents](redesign/admin-agents.jpg)
- [Admin agent bookings](redesign/admin-agent-bookings.jpg)
- [Admin agent coupons](redesign/admin-agent-coupons.jpg)
- [Admin traveller coupons](redesign/admin-traveller-coupons.jpg)
- [Admin settings](redesign/admin-settings.jpg)

## 5. Coverage

| Area | Pages and states | 9 widths | Light and dark | Accessibility |
|---|---|:-:|:-:|:-:|
| Public | Home, search, quote, group, contact, about, payment, 8 route pages, privacy, terms, 404 | Yes | Yes | Yes. 6 route pages share the checked template |
| Search | Results, none, failed, slow, abroad, refused coupon, sign-in ran out, no match | Results | Results | Results, abroad, refused coupon |
| Forms | Trip, flight, group and contact: empty, wrong, sending, saved, failed | First view | Yes | Empty, wrong and saved |
| Account | Sign in, code, sign up in 4 steps, agent application | First step | Yes | First view and wrong code |
| Traveller | Trips: coming, check-in open, closed, late, past, none, failed. Coupon | Yes | Yes | Yes |
| Agent | Search, results, expired prices, request, rate form, requests, coupons, profile, pending, rejected, blocked | Yes | Yes | Yes |
| Admin | Leads, agents, one agent, bookings with all steps, both coupon pages, settings | Yes | Yes | Yes |
| Package page | The empty Vietnam draft, in a local preview | 2 | Light | Yes |
| Internal tools | Not part of this work | | | |

Widths: 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Up to 1024 px in light and from 1280 px in dark.

## 6. Test results

All with a made-up server on this computer.

| Check | Result |
|---|---|
| Your Playwright suite, Chromium | 21 of 21 |
| Your Playwright suite, WebKit (Safari's engine) | 21 of 21 |
| Recorded flows: 25 public, 22 signed in, compared with the old site | 47 of 47. Same requests, messages and rules, except for section 3 |
| New behaviour, such as Back, Undo and expiring prices | 16 of 16 |
| Widths | 378 checks, no page scrolls sideways |
| Firefox and WebKit, 24 pages each at 390 and 1440 px | 96 of 96 open without errors |
| Links and fields compared with the old site, 42 pages | None lost. Fields of closed leads appear when the lead is open |
| Production build | Works |

One test of your suite changed: UX-01 read the colours of a gradient, and the header now has one flat colour. The project has no lint setup and no unit tests for the website.

## 7. Accessibility

- axe, WCAG 2.2 A and AA plus best practice: **no findings** in 152 page runs and 34 runs with menus, dialogs, calendars and wrong forms open.
- Keyboard: every stop on the homepage and in the results is visible and not hidden under the header.
- All text pairs are at least 4.5:1 in both themes.

Not checked: a person using a screen reader, and real phones.

## 8. Hallmark

- 12 pages: no design errors. Two kinds of messages remain. They name things that were moved on purpose: the second copy of the airport fields, and the fields of closed leads and requests.
- The remaining habits are explained in the first lines of [index.css](../frontend/bhumi-holiday/src/index.css).
- Hallmark also suggests a review by a second, independent reviewer. That was not done.

## 9. Audit issues

### Fixed (79)

| Issue | Was | Now |
|---|---|---|
| [HOM-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-01) | Two forms compete on the home page | The quote form comes first, the search has its own section. "Find a flight" in the first screen leads to it |
| [HOM-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-02) | The headline speaks only to people who already hold a quote | "No quote yet? Tell us the trip" stands below the buttons |
| [HOM-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-03) | After closing time the page makes two promises | One live promise, the same beside the form and on the button |
| [HOM-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-04) | Every section has the same shape | Example quote, form with next steps, search with a route list, service rows, numbered steps, payment rule |
| [HOM-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-05) | The airline strip looks clickable and says too much | One sentence below the search |
| [HOM-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-06) | The closing blue band repeats the hero | Replaced by the payment rule and a link to the bank details |
| [SRCH-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-01) | The conditions of a fare stand below the last result | The conditions stand above the first result, and again in the enquiry |
| [SRCH-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-03) | A failed search is a dead end | "Try again", the day before and after, and "Ask us to find a flight", which saves a lead |
| [SRCH-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-04) | Back on a phone leaves the page instead of closing the dialog | Back closes dialogs and returns to step 1 |
| [SRCH-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-05) | A slow search shows grey shapes and no words | Words while searching, and a way to ask the team after 8 seconds |
| [SRCH-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-06) | The Enquire button shows the WhatsApp logo but opens a form | Plain main button |
| [SRCH-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-07) | Editing a search on a phone shows "Ahmed..." and "Mumb..." | Full names in the phone form |
| [SRCH-08](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-08) | Airport fields show the supplier's label and cut off the code | "Mumbai (BOM)" in the field, the airport name below |
| [SRCH-11](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-11) | The coupon appears in three places with two Apply buttons | Only in the search form |
| [SRCH-13](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-13) | A nearby airport is named only by its code | "Lands at Navi Mumbai (NMI), not Mumbai (BOM)" |
| [SRCH-14](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-14) | Nothing tells parents what to do with a baby | A line appears once children are added |
| [SRCH-10](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-10) | "3+ stops" hides flights with more than 3 | Finds 3 stops and more |
| [SRCH-15](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-15) | The same facts repeat on every card | Date once above the list. Total only from two travellers on |
| [SRCH-16](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-16) | The sticky search bar does not line up with the page | Same page width |
| [QTE-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#qte-01) | The page never shows what a checked quote looks like | Example quote with notes beside it |
| [GRP-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#grp-02) | Useful tips come after the form | The tips stand below the notes field |
| [GRP-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#grp-03) | Radio buttons look different from the same choice elsewhere | Large framed options everywhere |
| [RTE-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#rte-02) | Sample data is presented as fact | "First and last non-stop we found" |
| [RTE-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#rte-03) | Times are one long line of digits | Grouped by part of the day |
| [PAY-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#pay-01) | The warning comes after the account numbers | Two warnings above the accounts |
| [CON-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#con-01) | The page does not say whether you are open now | Live status and the next holiday |
| [CON-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#con-02) | "Call or WhatsApp" only calls | Two links |
| [NF-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nf-01) | The 404 page offers no human | "Check my quote", phone number and office status |
| [NAV-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nav-01) | The trust pages are missing from the desktop menu | How payment works, About us and Contact are in the menu |
| [NAV-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nav-02) | There is no phone number in the header | Phone number with the office status; a call button on smaller screens |
| [NAV-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nav-05) | Messages cover the logo and menu, and pile up | At the bottom, and only for results that cannot be seen on the page |
| [NAV-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nav-04) | Security icons and badges prove nothing | Removed |
| [BRD-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-01) | The logo and the website belong to two companies | Palette from the sails of the logo |
| [BRD-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-03) | Most text is too small for older customers | 17 px text, 14 px at least |
| [BRD-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-02) | Five decorative layers lie behind the hero | One flat colour |
| [BRD-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-04) | Green, amber and red mean too many things | One meaning each. Prices in the text colour |
| [BRD-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-05) | Corners, labels and weights follow no rule | One corner size, two weights, no capitals |
| [BRD-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#brd-06) | A full blue screen appears before every work area | One quiet line |
| [WA-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#wa-01) | The WhatsApp button covers the copy button of the account number | The button avoids every link, button and field |
| [WA-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#wa-02) | It also covers ticket downloads and the main coupon button | Same fix |
| [WA-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#wa-03) | "General enquiry" opens an empty chat | Opens with the prepared general message. The page name is not added |
| [WA-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#wa-04) | The bubble pulses all the time in colours from nowhere | Still, in one green |
| [ENQ-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-02) | The confirmation is easy to lose | Copy button, and "We have your number" |
| [ENQ-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-04) | "Copy the message instead" saves no lead | Saves the lead, then shows the number |
| [ENQ-08](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-08) | Three fields point to help text that does not exist | Only set when there is help or an error |
| [AUTH-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-02) | "This account already exists" comes after all the work | Signed in right after the code |
| [TRV-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-01) | The booking code is small and far down | First on the page, 60 px, with Copy |
| [TRV-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-02) | A delayed flight disappears from the top | Stays on top until 6 hours after the planned departure |
| [AUTH-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-03) | A correct code is reported as an error | Goes on to the name field with "Your email is confirmed" |
| [TRV-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-03) | The next trip names only the destination | Both cities and codes. The terminal is not saved by the server |
| [TRV-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-04) | Nothing explains where enquiries went | One sentence in the empty state |
| [TRV-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-05) | The coupon is the loudest thing on the page | A few quiet lines at the side |
| [AUTH-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-04) | One thing has four names | "Code" everywhere, OTP once in brackets |
| [AUTH-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-07) | The examples are John Doe and a rocket | Removed |
| [TRV-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#trv-06) | A sales condition stands next to finished trips | Removed |
| [AGT-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-01) | My enquiries cannot be searched or filtered | Table with search and status filter, in the newest 200 requests |
| [AGT-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-02) | A request is called enquiry, request and booking | "Request" everywhere |
| [AGT-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-03) | Expired fares still look valid | Countdown. At zero the buttons lock and "Search again" appears |
| [AGT-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-06) | Payment sends agents out of their workspace | Accounts inside the request, with copy buttons for amount and number |
| [AGT-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-07) | The hotel and package rate form is hidden at the end | Directly below the search |
| [AGT-08](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-08) | The rate form does not jump to the first mistake | Focus moves to the first mistake |
| [AGT-09](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-09) | Agent results can only be sorted by price | Same sort menu as travellers, and airline suggestions |
| [AGT-10](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-10) | Dialogs leave a bright strip at the top | Dialogs cover the whole page |
| [AGT-11](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-11) | Prices float in the middle of phone cards | Left on phones, right on wide screens |
| [TKT-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-01) | The ticket form starts with the admin as passenger and recipient | Both start empty |
| [ADM-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-01) | Two leads fill a whole screen | Table with a side panel. 25 leads need 2,102 px instead of 10,167 |
| [ADM-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-02) | A new lead pushes the list down under the mouse | "Show 1 new lead" above the list |
| [ADM-09](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-09) | "Mark issued" is the strongest button before the fare is confirmed | The next step is the filled button. The rule itself is unchanged |
| [ADM-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-04) | Writing on WhatsApp does not count as contact | Offers "Mark as contacted" after WhatsApp |
| [ADM-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-05) | One arrow key changes a status | "Undo" for 8 seconds |
| [ADM-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-06) | The tabs show no numbers | Counts on three tabs |
| [ADM-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-07) | On a phone the menu takes four rows and scrolls away | One row that scrolls sideways and stays in view |
| [ADM-12](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-12) | Settings have two Save buttons and no warning | "Not saved yet", and a question before the tab closes |
| [TKT-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-04) | Two switches do not work with the keyboard, and one does nothing | Real check box. The one without effect is gone |
| [TKT-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-06) | The dialog is called "Download ticket" but creates one | "Create e-ticket", with "Create and email" and "Create and download" |
| [ADM-14](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-14) | Cancelling has no way back on agent bookings | Added |
| [A11Y-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#a11y-01) | Small touch targets in the work areas | 44 px on touch screens |
| [A11Y-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#a11y-02) | Two contrast values are just below the limit | Every pair passes in both themes |
| [A11Y-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#a11y-03) | Spoken names differ from visible ones | Spoken names start with the visible text |

### Partly fixed (12)

| Issue | Was | Now |
|---|---|---|
| [SRCH-09](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-09) | Filters ask people to type what the page already knows | Airline suggestions from the results. No tick boxes and no time of day yet |
| [RTE-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#rte-01) | Sample timetables will soon be out of date | The date now stands beside the heading. Someone still has to refresh the tables |
| [PAY-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#pay-03) | Nobody tells customers to add their enquiry number | Agents are told which number to write. Travellers are not |
| [NAV-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#nav-03) | The footer is longer than the page above it | Same links, lighter look. It is hardly shorter on phones (1,366 px, was 1,391) |
| [TRU-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tru-02) | No person, photo, GST number, founding year or review anywhere | The sections are ready and appear once you fill them in |
| [CPN-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#cpn-01) | Customers without a coupon are congratulated on "N/A" | No more "N/A" and no confetti. The page itself stays |
| [AGT-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-04) | Nobody tells the agent that something changed | Lists refresh every minute. There are no emails |
| [AGT-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-05) | Expired and cancelled requests lead nowhere | A link back to the search. The old trip is not filled in, because the server sends no airport codes |
| [AGT-12](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#agt-12) | A waiting applicant learns almost nothing | Shows the date of the application. No usual waiting time |
| [ADM-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-03) | The longest waiting lead is at the bottom | "Longest wait first" can be chosen. The page still opens with the newest |
| [TKT-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-02) | The ticket prints made-up numbers and names | The form warns about empty names. The PDF is unchanged |
| [ADM-08](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-08) | Search works only by number or name | Agents can be searched. Leads and bookings need a server change |

### Open (25)

| Issue | What | Why |
|---|---|---|
| [HOM-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#hom-07) | With train messages on, the only experience claim is about trains | Your decision |
| [SRCH-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-02) | With a coupon, the two prices on a card do not add up | Needs a rule and a server change |
| [SRCH-17](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-17) | International trips leave without a trace | Your decision |
| [SRCH-12](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#srch-12) | The tax split arrives from the server but is never shown | Optional |
| [GRP-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#grp-01) | The smallest group is 2, but the page speaks of weddings and parties | Your decision |
| [RTE-04](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#rte-04) | "Ask about this route" skips lead saving | Your decision |
| [PAY-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#pay-02) | Bank details have no page of their own | Needs a new page |
| [CON-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#con-03) | No map, directions or photo of the office | Needs a map link or photo from you |
| [LEG-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#leg-01) | The privacy policy names two services that the site no longer matches | Legal text |
| [TRU-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tru-01) | Google says the business is permanently closed | Has to be fixed in your Google listing |
| [TOOL-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tool-01) | A password is written into a page in the repository | Internal tools were not approved for this work |
| [TOOL-02](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tool-02) | Five internal tools have five designs | Same |
| [ENQ-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-01) | The quote itself cannot be sent with the enquiry | Needs file upload on the server |
| [ENQ-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-03) | The trip form never asks what is needed | Your decision |
| [ENQ-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-05) | Four forms, two ways to ask for permission | Consent wording is yours to decide |
| [ENQ-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-06) | The contact form needs more than the enquiry does | Your decision |
| [ENQ-07](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#enq-07) | The flight message reads like a printout | You asked to keep the WhatsApp messages |
| [AUTH-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-01) | Travellers must give PAN and address to see a ticket | Your decision |
| [AUTH-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-05) | Signup accepts a phone number that cannot exist | The rule is in the specification |
| [AUTH-06](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#auth-06) | Signup asks for the name twice | Your decision |
| [ADM-10](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-10) | Tickets are typed from scratch | Needs a server change |
| [ADM-11](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-11) | A normal coupon cannot be created | The rule is on the server |
| [TKT-03](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-03) | Every ticket says it cannot be refunded | PDF text on the server |
| [ADM-13](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#adm-13) | No holidays are set on the live site | Set them in Admin, Settings |
| [TKT-05](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tkt-05) | The ticket does not look like your business | PDF template on the server |

## 10. Limits of this check

- The live site, the real server, real codes, real emails and real PDFs were not used. Try one enquiry, one sign-in and one ticket on a test server before you go live.
- The fonts load from Google, as before. Without them the page falls back to similar widths.
- Searching requests covers the newest 200, because the server cannot search for agents.
- "Longest wait first" asks the server for its last page, because it sorts newest first only.

## 11. Decisions I need from you

1. **Google listing:** it says the business is permanently closed. Only you can correct it ([TRU-01](BHUMI_HOLIDAYS_UI_UX_AUDIT.md#tru-01)).
2. **Who you are:** owner's name and photo, founding year, GST number, real reviews. The sections are ready.
3. **PAN and address:** must travellers give them before they can see a ticket?
4. **Saving of a coupon:** is the maximum for each person or for the booking? Today the two prices can differ.
5. **Trips abroad and route questions:** should they save a lead before WhatsApp opens?
6. **Quotes:** may customers upload the quote with the enquiry?
7. **Ticket PDF:** is every ticket really non-refundable, with 15 kg and 7 kg? What should stand for an empty name?
8. **Agents:** do they get an email when a request changes?
9. **Leads:** should the page open with the longest wait first?
10. **Group size:** is 2 the right minimum?
11. **Coupon page:** keep `/coupon-success` or send people to My trips?
12. **Privacy policy:** which company runs the assistant's language model?
13. **Internal tools:** which of the five may be redesigned? One of them has a password written into the page. Change that password soon.

## 12. Files

**Changed (74)**

- [README.md](../README.md)
- [bhumi-holidays-qa-audit/playwright-tests/regression.spec.mjs](../bhumi-holidays-qa-audit/playwright-tests/regression.spec.mjs)
- [docs/FUNCTIONAL_SPECIFICATION.md](../docs/FUNCTIONAL_SPECIFICATION.md)
- [frontend/bhumi-holiday/README.md](../frontend/bhumi-holiday/README.md)
- [frontend/bhumi-holiday/index.html](../frontend/bhumi-holiday/index.html)
- [frontend/bhumi-holiday/package-lock.json](../frontend/bhumi-holiday/package-lock.json)
- [frontend/bhumi-holiday/package.json](../frontend/bhumi-holiday/package.json)
- [frontend/bhumi-holiday/src/App.jsx](../frontend/bhumi-holiday/src/App.jsx)
- [frontend/bhumi-holiday/src/AppRoot.jsx](../frontend/bhumi-holiday/src/AppRoot.jsx)
- [frontend/bhumi-holiday/src/components/CodeInput.jsx](../frontend/bhumi-holiday/src/components/CodeInput.jsx)
- [frontend/bhumi-holiday/src/components/CouponCard.jsx](../frontend/bhumi-holiday/src/components/CouponCard.jsx)
- [frontend/bhumi-holiday/src/components/CouponField.jsx](../frontend/bhumi-holiday/src/components/CouponField.jsx)
- [frontend/bhumi-holiday/src/components/CouponNotice.jsx](../frontend/bhumi-holiday/src/components/CouponNotice.jsx)
- [frontend/bhumi-holiday/src/components/CustomDatePicker.jsx](../frontend/bhumi-holiday/src/components/CustomDatePicker.jsx)
- [frontend/bhumi-holiday/src/components/EnquiryForm.jsx](../frontend/bhumi-holiday/src/components/EnquiryForm.jsx)
- [frontend/bhumi-holiday/src/components/ErrorBoundary.jsx](../frontend/bhumi-holiday/src/components/ErrorBoundary.jsx)
- [frontend/bhumi-holiday/src/components/FlightCard.jsx](../frontend/bhumi-holiday/src/components/FlightCard.jsx)
- [frontend/bhumi-holiday/src/components/FlightSearchWidget.jsx](../frontend/bhumi-holiday/src/components/FlightSearchWidget.jsx)
- [frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx](../frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx)
- [frontend/bhumi-holiday/src/components/Footer.jsx](../frontend/bhumi-holiday/src/components/Footer.jsx)
- [frontend/bhumi-holiday/src/components/FormField.jsx](../frontend/bhumi-holiday/src/components/FormField.jsx)
- [frontend/bhumi-holiday/src/components/InternationalEnquiry.jsx](../frontend/bhumi-holiday/src/components/InternationalEnquiry.jsx)
- [frontend/bhumi-holiday/src/components/LeadResult.jsx](../frontend/bhumi-holiday/src/components/LeadResult.jsx)
- [frontend/bhumi-holiday/src/components/LegalPage.jsx](../frontend/bhumi-holiday/src/components/LegalPage.jsx)
- [frontend/bhumi-holiday/src/components/LoadingScreen.jsx](../frontend/bhumi-holiday/src/components/LoadingScreen.jsx)
- [frontend/bhumi-holiday/src/components/Logo.jsx](../frontend/bhumi-holiday/src/components/Logo.jsx)
- [frontend/bhumi-holiday/src/components/MyTrips.jsx](../frontend/bhumi-holiday/src/components/MyTrips.jsx)
- [frontend/bhumi-holiday/src/components/Navbar.jsx](../frontend/bhumi-holiday/src/components/Navbar.jsx)
- [frontend/bhumi-holiday/src/components/PageHeader.jsx](../frontend/bhumi-holiday/src/components/PageHeader.jsx)
- [frontend/bhumi-holiday/src/components/ResendCode.jsx](../frontend/bhumi-holiday/src/components/ResendCode.jsx)
- [frontend/bhumi-holiday/src/components/SkeletonCard.jsx](../frontend/bhumi-holiday/src/components/SkeletonCard.jsx)
- [frontend/bhumi-holiday/src/components/TicketModal.jsx](../frontend/bhumi-holiday/src/components/TicketModal.jsx)
- [frontend/bhumi-holiday/src/components/TrustSection.jsx](../frontend/bhumi-holiday/src/components/TrustSection.jsx)
- [frontend/bhumi-holiday/src/index.css](../frontend/bhumi-holiday/src/index.css)
- [frontend/bhumi-holiday/src/pages/AboutPage.jsx](../frontend/bhumi-holiday/src/pages/AboutPage.jsx)
- [frontend/bhumi-holiday/src/pages/CheckMyQuotePage.jsx](../frontend/bhumi-holiday/src/pages/CheckMyQuotePage.jsx)
- [frontend/bhumi-holiday/src/pages/ContactPage.jsx](../frontend/bhumi-holiday/src/pages/ContactPage.jsx)
- [frontend/bhumi-holiday/src/pages/CouponSuccess.jsx](../frontend/bhumi-holiday/src/pages/CouponSuccess.jsx)
- [frontend/bhumi-holiday/src/pages/Dashboard.jsx](../frontend/bhumi-holiday/src/pages/Dashboard.jsx)
- [frontend/bhumi-holiday/src/pages/FlightSearch.jsx](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx)
- [frontend/bhumi-holiday/src/pages/GroupQuotePage.jsx](../frontend/bhumi-holiday/src/pages/GroupQuotePage.jsx)
- [frontend/bhumi-holiday/src/pages/LandingPage.jsx](../frontend/bhumi-holiday/src/pages/LandingPage.jsx)
- [frontend/bhumi-holiday/src/pages/Login.jsx](../frontend/bhumi-holiday/src/pages/Login.jsx)
- [frontend/bhumi-holiday/src/pages/NotFound.jsx](../frontend/bhumi-holiday/src/pages/NotFound.jsx)
- [frontend/bhumi-holiday/src/pages/PackagePage.jsx](../frontend/bhumi-holiday/src/pages/PackagePage.jsx)
- [frontend/bhumi-holiday/src/pages/PaymentPage.jsx](../frontend/bhumi-holiday/src/pages/PaymentPage.jsx)
- [frontend/bhumi-holiday/src/pages/RoutePage.jsx](../frontend/bhumi-holiday/src/pages/RoutePage.jsx)
- [frontend/bhumi-holiday/src/pages/Signup.jsx](../frontend/bhumi-holiday/src/pages/Signup.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminAgentBookings.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminAgentBookings.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminAgentCoupons.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminAgentCoupons.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminAgents.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminAgents.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminArea.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminArea.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminCoupons.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminCoupons.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AdminSettings.jsx](../frontend/bhumi-holiday/src/pages/admin/AdminSettings.jsx)
- [frontend/bhumi-holiday/src/pages/admin/AgencySettings.jsx](../frontend/bhumi-holiday/src/pages/admin/AgencySettings.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentApply.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentApply.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentArea.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentArea.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentBookings.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentBookings.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentCoupons.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentCoupons.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx)
- [frontend/bhumi-holiday/src/pages/agent/AgentProfile.jsx](../frontend/bhumi-holiday/src/pages/agent/AgentProfile.jsx)
- [frontend/bhumi-holiday/src/pages/agent/BookingSent.jsx](../frontend/bhumi-holiday/src/pages/agent/BookingSent.jsx)
- [frontend/bhumi-holiday/src/pages/agent/RateRequestForm.jsx](../frontend/bhumi-holiday/src/pages/agent/RateRequestForm.jsx)
- [frontend/bhumi-holiday/src/pages/agent/ReviewBooking.jsx](../frontend/bhumi-holiday/src/pages/agent/ReviewBooking.jsx)
- [frontend/bhumi-holiday/src/store/AuthContext.jsx](../frontend/bhumi-holiday/src/store/AuthContext.jsx)
- [frontend/bhumi-holiday/src/store/SiteSettingsContext.jsx](../frontend/bhumi-holiday/src/store/SiteSettingsContext.jsx)
- [frontend/bhumi-holiday/src/utils/agentUtils.js](../frontend/bhumi-holiday/src/utils/agentUtils.js)
- [frontend/bhumi-holiday/src/utils/constants.js](../frontend/bhumi-holiday/src/utils/constants.js)
- [frontend/bhumi-holiday/src/utils/flightUtils.js](../frontend/bhumi-holiday/src/utils/flightUtils.js)
- [frontend/bhumi-holiday/src/utils/officeHours.js](../frontend/bhumi-holiday/src/utils/officeHours.js)
- [frontend/bhumi-holiday/src/utils/tripUtils.js](../frontend/bhumi-holiday/src/utils/tripUtils.js)
- [frontend/bhumi-holiday/src/utils/whatsappMessage.js](../frontend/bhumi-holiday/src/utils/whatsappMessage.js)
- [frontend/bhumi-holiday/tailwind.config.js](../frontend/bhumi-holiday/tailwind.config.js)

**New (25)**

- [frontend/bhumi-holiday/DESIGNSYSTEM.md](../frontend/bhumi-holiday/DESIGNSYSTEM.md)
- [frontend/bhumi-holiday/src/components/AuthFrame.jsx](../frontend/bhumi-holiday/src/components/AuthFrame.jsx)
- [frontend/bhumi-holiday/src/components/BankAccount.jsx](../frontend/bhumi-holiday/src/components/BankAccount.jsx)
- [frontend/bhumi-holiday/src/components/Choice.jsx](../frontend/bhumi-holiday/src/components/Choice.jsx)
- [frontend/bhumi-holiday/src/components/CopyButton.jsx](../frontend/bhumi-holiday/src/components/CopyButton.jsx)
- [frontend/bhumi-holiday/src/components/Dialog.jsx](../frontend/bhumi-holiday/src/components/Dialog.jsx)
- [frontend/bhumi-holiday/src/components/ExampleQuote.jsx](../frontend/bhumi-holiday/src/components/ExampleQuote.jsx)
- [frontend/bhumi-holiday/src/components/FactRows.jsx](../frontend/bhumi-holiday/src/components/FactRows.jsx)
- [frontend/bhumi-holiday/src/components/Notice.jsx](../frontend/bhumi-holiday/src/components/Notice.jsx)
- [frontend/bhumi-holiday/src/components/OpenNow.jsx](../frontend/bhumi-holiday/src/components/OpenNow.jsx)
- [frontend/bhumi-holiday/src/components/Pager.jsx](../frontend/bhumi-holiday/src/components/Pager.jsx)
- [frontend/bhumi-holiday/src/components/RecordList.jsx](../frontend/bhumi-holiday/src/components/RecordList.jsx)
- [frontend/bhumi-holiday/src/components/ServiceRows.jsx](../frontend/bhumi-holiday/src/components/ServiceRows.jsx)
- [frontend/bhumi-holiday/src/components/SiteFrame.jsx](../frontend/bhumi-holiday/src/components/SiteFrame.jsx)
- [frontend/bhumi-holiday/src/components/SplitSection.jsx](../frontend/bhumi-holiday/src/components/SplitSection.jsx)
- [frontend/bhumi-holiday/src/components/Steps.jsx](../frontend/bhumi-holiday/src/components/Steps.jsx)
- [frontend/bhumi-holiday/src/components/WorkArea.jsx](../frontend/bhumi-holiday/src/components/WorkArea.jsx)
- [frontend/bhumi-holiday/src/pages/admin/SaveRow.jsx](../frontend/bhumi-holiday/src/pages/admin/SaveRow.jsx)
- [frontend/bhumi-holiday/src/pages/agent/RequestList.jsx](../frontend/bhumi-holiday/src/pages/agent/RequestList.jsx)
- [frontend/bhumi-holiday/src/tokens.css](../frontend/bhumi-holiday/src/tokens.css)
- [frontend/bhumi-holiday/src/utils/bankAccounts.js](../frontend/bhumi-holiday/src/utils/bankAccounts.js)
- [frontend/bhumi-holiday/src/utils/useBackToClose.js](../frontend/bhumi-holiday/src/utils/useBackToClose.js)
- [frontend/bhumi-holiday/src/utils/useNow.js](../frontend/bhumi-holiday/src/utils/useNow.js)
- [frontend/bhumi-holiday/src/utils/useUnsavedWarning.js](../frontend/bhumi-holiday/src/utils/useUnsavedWarning.js)
- [frontend/bhumi-holiday/src/utils/useWide.js](../frontend/bhumi-holiday/src/utils/useWide.js)

**Removed (1)**

- `frontend/bhumi-holiday/src/pages/agent/BookingCard.jsx` (now `RequestList.jsx`)
