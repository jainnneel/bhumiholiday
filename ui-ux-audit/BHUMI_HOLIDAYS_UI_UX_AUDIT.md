# Bhumi Holidays: UI and UX audit

| | |
|---|---|
| Date | 1 January 2027 |
| Code | Branch `main`, commit `92e427c` |
| Live site | Same stylesheet as this commit, checked on 1 January 2027 |
| Method | Spec, README and all source files read. A copy of the site was built outside the repository and run against a mock API with made-up people. Playwright, axe and Hallmark were used |
| Application code | Not changed |

## Contents

1. [Executive summary](#1-executive-summary)
2. [Overall first impression](#2-overall-first-impression)
3. [Business positioning](#3-business-positioning)
4. [Competitor benchmarking](#4-competitor-benchmarking)
5. [Coverage matrix](#5-coverage-matrix)
6. [Page-by-page audit](#6-page-by-page-audit)
7. [Customer conversion analysis](#7-customer-conversion-analysis)
8. [Traveller experience](#8-traveller-experience)
9. [Agent experience](#9-agent-experience)
10. [Admin experience](#10-admin-experience)
11. [Mobile responsiveness](#11-mobile-responsiveness)
12. [Accessibility](#12-accessibility)
13. [Hallmark design violations](#13-hallmark-design-violations)
14. [Content and microcopy](#14-content-and-microcopy)
15. [Missing trust indicators](#15-missing-trust-indicators)
16. [Differences from the functional specification](#16-differences-from-the-functional-specification)
17. [Known business limitations](#17-known-business-limitations)
18. [Prioritised recommendations](#18-prioritised-recommendations)
19. [Recommended design system](#19-recommended-design-system)
20. [Implementation roadmap](#20-implementation-roadmap)
21. [Three design directions](#21-three-design-directions)
22. [What could not be verified](#22-what-could-not-be-verified)
23. [Full issue list](#23-full-issue-list)

---

## 1. Executive summary

The website works well and is honest. It does not yet show why anyone should trust this business with a bank transfer, and it looks like a template.

- **The engineering is solid.** No sideways scrolling in 378 page and width combinations. Only two kinds of accessibility findings in 152 automated runs. Forms keep what people typed, and the WhatsApp fallback works when saving fails.
- **The trust is missing.** There is no person, photo, GST number, founding year or review. Google still says the business is permanently closed.
- **The brand is missing.** The logo is a ship with brown sails. The site is blue with gradients.
- **The work areas are correct but slow.** Two leads fill a screen. Agents cannot search their own requests.
- **Two faults can hurt customers now.** The e-ticket form starts with the admin's own name as the passenger. On phones, the WhatsApp button covers the copy button of your bank account number.

There are 116 issues: 2 critical, 32 high, 57 medium and 25 low. 105 were reproduced in a browser, 3 were seen on the live site or the public web, and 8 come from reading the code.

### Fix these first

| # | What | Why | Effort |
|---|---|---|---|
| 1 | [TRU-01](#tru-01) Reopen the Google listing | Careful customers look there before they pay | Small, no code |
| 2 | [TKT-01](#tkt-01) Empty the passenger name and email on the ticket form | A ticket can go out in the wrong name | Small |
| 3 | [WA-01](#wa-01), [WA-02](#wa-02) Keep the WhatsApp button off bank details and tickets | It blocks the two most important taps on a phone | Small |
| 4 | [TRV-02](#trv-02) Keep delayed flights on top | A traveller at the gate sees "No upcoming trip" | Small |
| 5 | [SRCH-01](#srch-01) Put the fare conditions above the results | Today they are seven phone screens down | Small |

### Scores

These are judgements based on the evidence in this report, not measurements.

| Area | Score | Reason |
|---|---|---|
| Visual design | 5 / 10 | Clean and consistent, but every section has the same shape, and the hero has five decorative layers ([HOM-04](#hom-04), [BRD-02](#brd-02)) |
| Brand identity | 3 / 10 | The logo and the site share no colour, shape or idea ([BRD-01](#brd-01)) |
| First impression | 6 / 10 | The quote promise and reply time are clear at once. Visitors without a quote are left out ([HOM-02](#hom-02)) |
| Trust and credibility | 3 / 10 | Very good payment advice, but nobody behind it, and a closed Google listing ([TRU-01](#tru-01), [TRU-02](#tru-02)) |
| Conversion experience | 6 / 10 | Short forms and safe saving. Two competing entries, dead ends after failed searches, and no way to send the quote ([HOM-01](#hom-01), [SRCH-03](#srch-03), [ENQ-01](#enq-01)) |
| Navigation | 6 / 10 | Few levels and clear labels. Trust pages are hidden, and the footer is very long ([NAV-01](#nav-01), [NAV-03](#nav-03)) |
| Mobile usability | 7 / 10 | No layout breaks and good field sizes. The WhatsApp button, Back and the edit bar need work ([WA-01](#wa-01), [SRCH-04](#srch-04), [SRCH-07](#srch-07)) |
| Accessibility | 8 / 10 | Automated checks are nearly clean, and the keyboard works almost everywhere. The ticket switches and small links in the work areas are the exceptions ([TKT-04](#tkt-04), [A11Y-01](#a11y-01)) |
| Content quality | 7 / 10 | Plain, specific and honest. Terms vary, and some facts stand in the wrong place ([AUTH-04](#auth-04), [AGT-02](#agt-02)) |
| Traveller dashboard | 6 / 10 | The check-in help is excellent. The booking code is small and late ([TRV-01](#trv-01)) |
| Agent portal | 6 / 10 | Prices and statuses are explained well. Not built for many requests a day ([AGT-01](#agt-01), [AGT-03](#agt-03)) |
| Admin portal | 6 / 10 | Careful wording and safe confirmations. Low density and wrong order for a 30-minute promise ([ADM-01](#adm-01), [ADM-03](#adm-03)) |
| **Overall** | **6 / 10** | A reliable product that hides its best argument, which is you |

---

## 2. Overall first impression

![Home page on a desktop](screenshots/home-desktop.jpg)

**First five seconds.** A visitor learns that this is a travel agency in Ahmedabad, that it checks quotes, and that it replies within 30 minutes. That part works.

**What is missing in those five seconds:** flights, hotels and groups as services, a face, and any reason to believe the promise.

**What a visitor understands today**

| Can they tell that they can... | Answer |
|---|---|
| search for flights? | Only after scrolling, or from the menu |
| share an existing quote? | Yes, at once |
| ask for personal help? | Partly. "We" is never a person |
| ask for other travel options? | No, unless train messages are on |
| contact a real expert? | Only through the green button. There is no number at the top |

**Hallmark's four-line read**

- **Purpose:** people in Ahmedabad with a trip or a quote. The one action is to send it.
- **Works and stays:** the plain wording, the two-step form, the live reply time, the payment advice.
- **Looks generated:** blue gradient, identical cards, icons in rounded boxes, decoration behind text.
- **Broken:** the WhatsApp overlap, the coupon arithmetic, the ticket form, the delayed flight.

---

## 3. Business positioning

**What you sell is checking, not fares.** On 1 January 2027 I searched Ahmedabad to Mumbai for 20 January on three sites. Your lowest fare was ₹3,898 on IndiGo 6E-6285. Cleartrip listed the same flight for ₹3,898, and ixigo's date strip showed ₹3,898 for that day. One route on one day proves little, but it fits how such fares work. A customer will rarely choose you for the price on the screen.

**So lead with what portals cannot do:** read a quote, name what is missing, answer in 30 minutes, and help when a flight moves.

| You must explain | Today | Next step |
|---|---|---|
| What you do | Partly | Name the services on the first screen ([HOM-02](#hom-02)) |
| Why you | Weak | People, example quote, office ([TRU-02](#tru-02), [QTE-01](#qte-01)) |
| How booking works | Good | Keep. Show it beside the form |
| What happens after sending | Very good | Keep |
| When you reply | Very good, but two versions at night | [HOM-03](#hom-03) |
| How payment works | Good content, hidden page | [NAV-01](#nav-01), [PAY-01](#pay-01) |
| How to check you are real | Weak | [TRU-01](#tru-01), [TRU-02](#tru-02) |
| Help before and after booking | One line on About | Say it on the home page and in My trips |

**Which action deserves priority?** The enquiry. It carries all your services, and you can answer it better than a portal. Flight search is a good second door, because it turns into an enquiry too. They should stand side by side, not in a stack ([HOM-01](#hom-01)).

The three workflows (ENQ, AGT and the WhatsApp assistant) are separate in this report. Nothing below merges them.

---

## 4. Competitor benchmarking

Opened in a browser of about 1,200 px on 1 January 2027. "Seen" is what was on the screen. "For you" is my recommendation.

| Site | Seen | For you |
|---|---|---|
| MakeMyTrip, flights | A sign-in window covers the page on arrival. Then a wide search with the city in large type and the code below | Use the large city names. Never open with a sign-in |
| Cleartrip, results | Airline logos, prices for the days before and after, "Cheapest" and "Fastest" with price, stops with prices, and "Partial refundable" on each flight | Show a refund and baggage line per fare when you have it. Neighbouring days need more supplier calls, so this is later work |
| ixigo, results | First fares appear while "Getting all the available flights" is shown | Words while loading ([SRCH-05](#srch-05)) |
| EaseMyTrip, home | Codes in large type. "Secure payments, 24x7 support" under the button. A WhatsApp button above a bottom menu | One proof line under your button, with facts |
| Skyscanner, home | One row of fields, with "Direct flights" and "Add nearby airports" as tick boxes. No window on top | A "Non-stop only" tick box |
| Booking.com, home | A sign-in window on arrival. One row of fields | Same lesson as MakeMyTrip |
| Expedia, home | One panel with four choices: Stays, Flights, Cars, Packages | One entry with three choices ([HOM-01](#hom-01)) |
| TravelTriangle, home | Three questions: destination, duration, month. Phone number at the top, and again beside the first section | The closest model to yours. Show your number the same way ([NAV-02](#nav-02)) |
| TripJack, home | Agents sign in on the first screen | An agent entry in the header of the agent pages |
| TBO, home | A text about the company and two partner buttons | Nothing to copy |
| Linear, home | Its product picture shows lists with one line per item and a detail view | The model for leads and requests ([ADM-01](#adm-01)) |

**Not seen:** the agent areas of TBO and TripJack, and the work areas of Linear and Stripe. They need an account. What I say about dashboards is general design practice.

**Do not copy:** countdown sales, sign-in windows, coupon banners, seat maps or payment badges. You do not offer what they promise.

---

## 5. Coverage matrix

"Rendered" means opened in a browser from your code with made-up data. "Live" means read-only checks of the real site. Nothing was sent to the live site.

| Area | Page or part | Rendered | Widths | Dark mode | Accessibility run |
|---|---|:-:|:-:|:-:|:-:|
| Public | `/`, `/search`, `/check-my-quote`, `/group-booking`, `/contact`, `/about`, `/how-payment-works` | Yes | 9 | Yes | Yes |
| Public | Route pages: Mumbai, Delhi | Yes | 9 | Yes | Yes |
| Public | Route pages: Bengaluru, Goa, Hyderabad, Pune, Kolkata, Chennai | Yes | 9 | Yes | No, same template |
| Public | `/privacy`, `/terms`, 404 | Yes | 9 | Yes | Yes |
| Public | `/packages/vietnam`, unpublished | Preview only | 2 | No | No |
| Search states | Results, none found, failed, slow, abroad, refused coupon, no match, 18 travellers, bad link | Yes | 2 | Results only | Results, abroad, refused coupon |
| Forms | Trip (both steps, yes and no, errors, saved, failed, limit reached), flight, group, contact | Yes | 2 | No | First view only |
| Sign-in | `/login`, wrong code, no account. `/signup`, all 4 steps, account exists | Yes | 2, first step 9 | First step | First step |
| Traveller | `/dashboard` with trips, check-in open, closed, empty, past, delayed. `/coupon-success` | Yes | 9 | Yes | Yes |
| Agent | Search, results, request dialog, sent, rate form, requests, coupons, profile, pending, rejected, blocked, apply | Yes | 9 for pages, 2 for dialogs | Pages | Pages |
| Admin | Leads, agents, one agent, bookings (confirm, issue, low profit, cancel), agent coupons, traveller coupons, settings | Yes | 9 for pages, 2 for dialogs | Pages | Pages |
| Ticket | Dialog, and a PDF made with your own template and made-up passengers | Yes | 2 | No | No |
| Internal tools | Quote tool, older search, passport scanner, voucher checker, offers | First screen only, network blocked | 2 | None | No |
| WhatsApp | Prepared messages read as text. The assistant's conversation | Messages yes, assistant no | | | |
| Live site | Status of 8 addresses, settings, one fare search, speed of 3 pages | Live | | | |
| Live site, signed in | Traveller, agent, admin | **Not tested** | | | |

Widths: 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Dark mode was swept from 1280 px up, and checked for accessibility at 390 and 1440 px.

Browsers: Chromium for everything. Firefox and WebKit for 24 pages at two widths and for the search and enquiry flows. Both flows worked, and nothing overflowed.

---

## 6. Page-by-page audit

Sections 6 to 12 hold the issues. Each links to the line in the code.

"Effect on the user" and "Effect on the business" are my judgement. There is no visitor data to measure them.

### 6.1 Home page

![The whole home page](screenshots/home-full.jpg)

**Keep:** the headline's promise, the two-step form, the live reply time, and the short service texts.

<a id="hom-01"></a>

#### HOM-01. Two forms compete on the home page

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /. Source: [LandingPage.jsx:138](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L138) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | The trip enquiry comes first and a full flight search follows. Both ask for from and to, and nothing says which one to use. |
| Problem | Two blue full-width buttons, "Continue" and "Search flights", carry the same weight. |
| Why it matters | People with a simple flight need the second form but meet the first one. |
| Effect on the user | Hesitation, or the same trip typed twice. |
| Effect on the business | Flight visitors leave before they find the search. |
| Do this | One entry with three choices: Search flights, Check my quote, Group trip. Direction 2 shows it. At least add one line above each form. |

<a id="hom-02"></a>

#### HOM-02. The headline speaks only to people who already hold a quote

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | /. Source: [LandingPage.jsx:98](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L98) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-desktop.jpg) |
| Today | "Planning a holiday? Send us your quote before you pay." The first question is then "Do you already have a quote?" |
| Problem | A visitor who answers No has read a headline that was not for them. Flights, hotels and groups are not named on the first screen. |
| Why it matters | The five-second test fails for everyone without a quote. |
| Effect on the user | "Is this for me?" |
| Effect on the business | Fewer first enquiries from people who are just starting. |
| Do this | Keep the quote promise and add who else it serves, such as: "Or tell us the trip, and we find the flights, hotels and price." |

<a id="hom-03"></a>

#### HOM-03. After closing time the page makes two promises

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /. Source: [LandingPage.jsx:39](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L39) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-after-hours.jpg) |
| Today | On Saturday at 9:30 pm the hero says "Reply within 30 minutes", and the form says "by 10:30 am tomorrow". |
| Problem | Both are true, but only one applies now. |
| Why it matters | Your reply time is your strongest concrete promise. |
| Effect on the user | "Which one is it?" |
| Effect on the business | A broken promise in the customer's mind. |
| Do this | Show the same live text in both places. Say "Open now, until 8 pm" or "Closed now". |

<a id="hom-04"></a>

#### HOM-04. Every section has the same shape

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Visual design |
| Where | /. Source: [LandingPage.jsx:212](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L212) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | Centred heading, then a grid of white rounded cards: search, airlines, routes, services, steps. |
| Problem | Nothing on the page is more important than anything else. |
| Why it matters | Hallmark gates 3, 8 and 9. Identical cards are what makes it look generated. |
| Effect on the user | People skim past the offer. |
| Effect on the business | No memory of the brand. |
| Do this | Give each section the form of its content: routes as a table with times, steps as a numbered line, services as a list. |

<a id="hom-07"></a>

#### HOM-07. With train messages on, the only experience claim is about trains

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | /, when switched on. Source: [LandingPage.jsx:42](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L42) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trains-on-phone.jpg) |
| Today | "15 years of railway booking experience" appears, while the business shows no founding year. |
| Problem | It is the only number about experience, and nothing supports it. |
| Why it matters | It raises the question it should answer. |
| Effect on the user | "15 years of what?" |
| Effect on the business | A claim that may need proof. |
| Do this | Confirm it, then state the founding year for the whole business. |

<a id="hom-05"></a>

#### HOM-05. The airline strip looks clickable and says too much

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /. Source: [LandingPage.jsx:156](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L156) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | Six tiles with invented colour badges react to the mouse but do nothing. The title claims "All major airlines". |
| Problem | A hover effect promises an action. The claim depends on a supplier without a contract (spec 16.2). |
| Why it matters | A claim you cannot guarantee. |
| Effect on the user | Pointless clicks. |
| Effect on the business | Risk of a wrong promise. |
| Do this | Replace it with a plain sentence under the search: "Shows IndiGo, Air India, Air India Express, Akasa Air, SpiceJet and Star Air when they fly your route." |

<a id="hom-06"></a>

#### HOM-06. The closing blue band repeats the hero

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /. Source: [LandingPage.jsx:301](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L301) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | The same promise and the same two actions, above a footer that links both again. |
| Problem | The space before the footer is the best place for proof. |
| Why it matters | Repeated calls to action do not answer doubts. |
| Effect on the user | Nothing new. |
| Effect on the business | Missed trust moment. |
| Do this | Replace it with the people, the office and the payment rule. |


### 6.2 Flight search

![Results on a desktop](screenshots/results-desktop.jpg)

**Keep:** sorting by fare, "+1 day", the nearby airport warning, 20 results at a time, and leaving out the false seat count. Airport search works with the keyboard and with old city names.

**How many results are normal?** The live search returned 103 flights in 2.2 seconds. 83 had a stop, and the longest took 17 hours. Of the first 20, 18 were non-stop, so the default order is good.

<a id="srch-01"></a>

#### SRCH-01. The conditions of a fare stand below the last result

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | /search. Source: [FlightSearch.jsx:656](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L656) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-phone.jpg) |
| Today | "Separate PNRs per person at quoted fare" and "may change at issuance" appear once, after the list: 6,134 px down on a phone. |
| Problem | Nobody reads seven screens of flights to find the condition. |
| Why it matters | A family may expect one booking. The price in large green type looks final. |
| Effect on the user | Surprise after the enquiry. |
| Effect on the business | Arguments about price and PNRs, and lost trust. |
| Do this | Move one line above the first result: "We confirm the fare before you pay. Each person gets a separate booking code (PNR) at these fares." Repeat it in the enquiry dialog. |

<a id="srch-02"></a>

#### SRCH-02. With a coupon, the two prices on a card do not add up

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Functional defect |
| Where | /search, signed in. Source: [FlightSearch.jsx:209](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L209) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/coupon-prices-do-not-match.jpg) |
| Today | Three adults: ₹2,835 per person, but Total ₹9,047. Three times ₹2,835 is ₹8,505. |
| Problem | The maximum saving counts per person in one figure and once per booking in the other (spec 18.1, limit 1). |
| Why it matters | A price that fails a simple check looks like a hidden charge. |
| Effect on the user | "Where do the extra ₹542 come from?" |
| Effect on the business | The coupon damages the trust it should build. |
| Do this | Decide the rule first. Until then, show only the total saving for the booking, and work out the per-person fare as total divided by travellers. |

<a id="srch-03"></a>

#### SRCH-03. A failed search is a dead end

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /search. Source: [FlightSearch.jsx:690](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L690) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/search-failed.jpg) |
| Today | "The search did not work" or "No flights found", with no button. A toast repeats the same text over the menu. |
| Problem | No retry, no other date, and no way to hand the trip to the team. |
| Why it matters | Helping when the machine cannot is what this agency sells. |
| Effect on the user | The visitor leaves. |
| Effect on the business | A lead with route, date and travellers is thrown away. |
| Do this | Add "Try again" and "Ask us to find this flight", which opens the enquiry with the trip filled in and saves a lead. Remove the toast. |

<a id="srch-04"></a>

#### SRCH-04. Back on a phone leaves the page instead of closing the dialog

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /search, and step 2 of the enquiry. Source: [FlightSearch.jsx:34](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L34) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/enquiry-dialog.jpg) |
| Today | With the enquiry open, Back returned to the home page. On step 2 of the trip form, Back left the form. |
| Problem | Dialogs and steps are not part of the browser history. |
| Why it matters | On Android, Back is how people close things. |
| Effect on the user | Results, filters and typed details are gone. |
| Effect on the business | Lost enquiries at the last step. |
| Do this | Add a history entry when a dialog or step opens, and close it on Back. |

<a id="srch-17"></a>

#### SRCH-17. International trips leave without a trace

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Business decision |
| Where | /search. Source: [InternationalEnquiry.jsx:28](../frontend/bhumi-holiday/src/components/InternationalEnquiry.jsx#L28) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/international-phone.jpg) |
| Today | An airport abroad leads to a WhatsApp link only. No lead is saved (spec 5.2). |
| Problem | If the visitor does not press Send, the team never hears of the trip. |
| Why it matters | These are usually the larger bookings. |
| Effect on the user | Must start again elsewhere. |
| Effect on the business | Invisible loss. |
| Do this | Show the trip enquiry with from, to, month and travellers filled in. Save it, then offer WhatsApp. Needs your approval. |

<a id="srch-05"></a>

#### SRCH-05. A slow search shows grey shapes and no words

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search. Source: [FlightSearch.jsx:503](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L503) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/slow-search-phone.jpg) |
| Today | After 6 of 20 seconds the page shows "Searching..." on a faded button and grey blocks. On a phone they start below the first screen. |
| Problem | Nothing says how long it takes or what is happening. |
| Why it matters | The supplier may need 20 seconds per step. A real search took 2.2 seconds on 1 January 2027. |
| Effect on the user | "Is it stuck?" |
| Effect on the business | Repeated taps and abandoned searches on slow days. |
| Do this | Put one line above the blocks: "Asking the airlines. This can take up to 20 seconds." After 8 seconds add "Still looking", with a link to ask the team. Scroll to it on phones. |

<a id="srch-06"></a>

#### SRCH-06. The Enquire button shows the WhatsApp logo but opens a form

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search. Source: [FlightSearch.jsx:239](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L239) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-desktop.jpg) |
| Today | A green button with the WhatsApp logo opens a dialog that asks for name and number. |
| Problem | The same logo means "opens WhatsApp" everywhere else on the site. |
| Why it matters | People who avoid WhatsApp skip it. People who want it meet a form. |
| Effect on the user | A small broken promise at the main action. |
| Effect on the business | Fewer clicks on the most valuable button. |
| Do this | Use the primary button colour and the label "Ask for this fare", without the logo. Keep green for links that really open WhatsApp. |

<a id="srch-07"></a>

#### SRCH-07. Editing a search on a phone shows "Ahmed..." and "Mumb..."

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search, 390 px. Source: [FlightSearchWidget.jsx:317](../frontend/bhumi-holiday/src/components/FlightSearchWidget.jsx#L317) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/edit-search-phone.jpg) |
| Today | The edit bar squeezes both airports into half a row, so neither city can be read. |
| Problem | The bar reuses the desktop row. |
| Why it matters | The two fields people came to change are the two they cannot read. |
| Effect on the user | Wrong route chosen. |
| Effect on the business | Repeated searches. |
| Do this | Stack the two airports on phones. Show city and code only: "Ahmedabad AMD". |

<a id="srch-08"></a>

#### SRCH-08. Airport fields show the supplier's label and cut off the code

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /, /search, route pages, agent search. Source: [FlightSearchWidget.jsx:42](../frontend/bhumi-holiday/src/components/FlightSearchWidget.jsx#L42) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-desktop.jpg) |
| Today | "Ahmedabad, IN - Sardar Vallabhbhai Patel Interna…" |
| Problem | The useful parts are the city and the code. The label leads with punctuation and loses the code at the end. |
| Why it matters | All five flight sites opened for this audit put the city or the code first. |
| Effect on the user | Harder to check the trip at a glance. |
| Effect on the business | Looks like raw data. |
| Do this | Show "Ahmedabad" in bold with "AMD, Sardar Vallabhbhai Patel" below. Keep the full label in the value that is sent. |

<a id="srch-09"></a>

#### SRCH-09. Filters ask people to type what the page already knows

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /search. Source: [FlightSearch.jsx:555](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L555) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/filters-no-match.jpg) |
| Today | Airline, flight number and two prices are empty text fields. "Vistara" gives no flights and no hint. |
| Problem | The page knows which airlines are in the results, but does not list them. |
| Why it matters | A real search for this route gave 103 flights, 83 of them with a stop. |
| Effect on the user | Typing and guessing. |
| Effect on the business | Long lists and no choice. |
| Do this | Offer tick boxes for the airlines found, "Non-stop only", and morning, afternoon, evening and night. Keep a maximum price. |

<a id="srch-11"></a>

#### SRCH-11. The coupon appears in three places with two Apply buttons

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search, signed in. Source: [CouponCard.jsx:39](../frontend/bhumi-holiday/src/components/CouponCard.jsx#L39) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/coupon-in-three-places.jpg) |
| Today | A card above the form, a line inside the form, and a chip above the results. A removed code is crossed out. |
| Problem | Two controls do one job. A crossed-out code reads as expired. |
| Why it matters | One state should have one place. |
| Effect on the user | "Is my coupon working?" |
| Effect on the business | Messages to the team about valid coupons. |
| Do this | Keep only the line inside the form and the chip above the results. Write "Not used" instead of crossing the code out. |

<a id="srch-13"></a>

#### SRCH-13. A nearby airport is named only by its code

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search. Source: [FlightCard.jsx:64](../frontend/bhumi-holiday/src/components/FlightCard.jsx#L64) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-desktop.jpg) |
| Today | "Arrives at NMI, not BOM" |
| Problem | Few travellers know that NMI is Navi Mumbai. |
| Why it matters | The two airports are far apart by road. |
| Effect on the user | A taxi to the wrong airport. |
| Effect on the business | A complaint after travel. |
| Do this | Write "Lands at Navi Mumbai (NMI), not Mumbai (BOM)". |

<a id="srch-14"></a>

#### SRCH-14. Nothing tells parents what to do with a baby

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search, /. Source: [FlightSearchWidget.jsx:434](../frontend/bhumi-holiday/src/components/FlightSearchWidget.jsx#L434) |
| Evidence | Read in the code, not tested. [Screenshot](screenshots/results-phone.jpg) |
| Today | The form has adults and children, without ages. Infants cannot be searched (spec 5.1). |
| Problem | The limit is known, but the page does not say it. |
| Why it matters | A parent enters a baby as a child and sees a full fare. |
| Effect on the user | Wrong total. |
| Effect on the business | Rework for the team. |
| Do this | Add a line under Children: "Under 2? Leave them out here and tell us in your enquiry." Confirm the ages with the team. |

<a id="srch-10"></a>

#### SRCH-10. "3+ stops" hides flights with more than 3

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Functional defect |
| Where | /search. Source: [flightUtils.js:319](../frontend/bhumi-holiday/src/utils/flightUtils.js#L319) |
| Evidence | Rendered and tested locally with made-up data |
| Today | With five matching test flights, the filter showed three (spec 18.1, limit 3). |
| Problem | It compares for exactly 3. |
| Why it matters | A filter that hides matches is wrong, even if such flights are rare. |
| Effect on the user | Flights are missing without notice. |
| Effect on the business | Small, but easy to prove. |
| Do this | Use "3 or more" in the comparison, or replace the option with "Non-stop" and "1 stop or fewer". |

<a id="srch-12"></a>

#### SRCH-12. The tax split arrives from the server but is never shown

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Optional enhancement |
| Where | /search. Source: [FlightSearch.jsx:209](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L209) |
| Evidence | Seen on the live site or the public web |
| Today | Live results contain `baseFareTotal` and `taxesTotal`. The page drops them. |
| Problem | People who compare quotes ask exactly this. |
| Why it matters | "We show you what is missing" should start with your own prices. |
| Effect on the user | One more question on WhatsApp. |
| Effect on the business | A cheap proof of honesty is left unused. |
| Do this | Show "Includes ₹1,544 taxes" under the total, or in the enquiry dialog. |

<a id="srch-15"></a>

#### SRCH-15. The same facts repeat on every card

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /search. Source: [FlightCard.jsx:30](../frontend/bhumi-holiday/src/components/FlightCard.jsx#L30) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-desktop.jpg) |
| Today | The date is on all 20 cards, in the bar and in the heading. For one traveller, "₹3,149 per person" stands above "Total ₹3,149". |
| Problem | Repetition takes the place of facts that differ, such as baggage. |
| Why it matters | Only what differs helps to choose. |
| Effect on the user | More to read. |
| Effect on the business | Longer pages. |
| Do this | Remove the date from cards. Show the total only from two travellers on. |

<a id="srch-16"></a>

#### SRCH-16. The sticky search bar does not line up with the page

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /search, from 1280 px. Source: [FlightSearch.jsx:178](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L178) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-desktop.jpg) |
| Today | The bar starts at 92 px and the results at 112 px. |
| Problem | The bar has its own padding. |
| Why it matters | Edges that nearly match look like a mistake. |
| Effect on the user | Slight disorder. |
| Effect on the business | None measurable. |
| Do this | Give the bar the same container padding as the results. |


### 6.3 Check my quote

This page can become your strongest way to win customers. It offers something the large portals do not. It needs proof, and it needs to accept the quote itself ([ENQ-01](#enq-01)).

<a id="qte-01"></a>

#### QTE-01. The page never shows what a checked quote looks like

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Optional enhancement |
| Where | /check-my-quote. Source: [CheckMyQuotePage.jsx:13](../frontend/bhumi-holiday/src/pages/CheckMyQuotePage.jsx#L13) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/quote-page.jpg) |
| Today | Four points say what you look at. There is no example. |
| Problem | A new kind of service has to be seen to be understood. |
| Why it matters | This could be your strongest way to win customers, because large portals do not offer it. |
| Effect on the user | "What do I get?" |
| Effect on the business | Fewer quotes sent in. |
| Do this | Show one example quote with your notes beside it. Direction 1 is built on this idea. |


### 6.4 Group booking

**Keep:** the steps, the plain language, and the message that names must match the ID.

<a id="grp-01"></a>

#### GRP-01. The smallest group is 2, but the page speaks of weddings and parties

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | /group-booking. Source: [GroupQuotePage.jsx:47](../frontend/bhumi-holiday/src/pages/GroupQuotePage.jsx#L47) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/group-page.jpg) |
| Today | The form accepts 2. The flight search suggests a group quote from 7. The example is 25. |
| Problem | The text no longer names a number, so the old mismatch is milder, but three figures remain. |
| Why it matters | A couple who uses this form skips the faster flight search. |
| Effect on the user | Wrong form. |
| Effect on the business | Small trips in the group queue. |
| Do this | Decide the minimum (spec 18.2, question 2). Below it, show: "For small groups, search flights instead." |

<a id="grp-02"></a>

#### GRP-02. Useful tips come after the form

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /group-booking. Source: [GroupQuotePage.jsx:243](../frontend/bhumi-holiday/src/pages/GroupQuotePage.jsx#L243) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/group-page.jpg) |
| Today | "Worth adding to your message" stands at the end of the page, two sections below the message field. |
| Problem | By then the form has been sent. |
| Why it matters | Good advice in the wrong place. |
| Effect on the user | Missing details. |
| Effect on the business | More questions back and forth. |
| Do this | Move the four tips next to the notes field, as tick boxes: "Dates can move", "Guests from other cities", "Children", "Extra baggage". |

<a id="grp-03"></a>

#### GRP-03. Radio buttons look different from the same choice elsewhere

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /group-booking. Source: [GroupQuotePage.jsx:187](../frontend/bhumi-holiday/src/pages/GroupQuotePage.jsx#L187) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/group-page.jpg) |
| Today | Return and One way are small plain radio buttons. Yes and No on the home page are large framed ones. |
| Problem | Two designs for one kind of choice. |
| Why it matters | Consistency helps people trust what they know. |
| Effect on the user | Smaller target. |
| Effect on the business | None measurable. |
| Do this | Use the large version everywhere. |


### 6.5 Route pages

All eight pages use one template with their own facts. The texts on airports, terminals and city transport are specific and useful. I checked the texts for clarity, not each travel fact.

<a id="rte-01"></a>

#### RTE-01. Sample timetables will soon be out of date

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | All eight route pages. Source: [flightRoutes.js:4](../frontend/bhumi-holiday/src/utils/flightRoutes.js#L4) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/route-mumbai.jpg) |
| Today | Tables show one search of 23 December 2026 for travel on 20 January 2027. The note is in 12 px type below the table. |
| Problem | After 20 January the sample day is in the past. Nobody is reminded to refresh it. |
| Why it matters | Old times on a travel site weaken trust in the live fares too. |
| Effect on the user | Plans around a flight that no longer exists. |
| Effect on the business | Wrong expectations. |
| Do this | Put the date in the heading: "Departures we saw for 20 January". Decide who refreshes it, or hide the table after the sample day. |

<a id="rte-02"></a>

#### RTE-02. Sample data is presented as fact

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | All eight route pages. Source: [RoutePage.jsx:65](../frontend/bhumi-holiday/src/pages/RoutePage.jsx#L65) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/route-mumbai.jpg) |
| Today | "First and last non-stop: 00:50 and 21:55" stands under "at a glance", without the note. |
| Problem | The reader cannot know that it comes from one search. |
| Why it matters | The note below the table does not reach up to the tiles. |
| Effect on the user | Overconfidence. |
| Effect on the business | Same as RTE-01. |
| Do this | Write "First and last non-stop we found", or move the tile to the table. |

<a id="rte-04"></a>

#### RTE-04. "Ask about this route" skips lead saving

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | All eight route pages. Source: [RoutePage.jsx:143](../frontend/bhumi-holiday/src/pages/RoutePage.jsx#L143) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/route-mumbai.jpg) |
| Today | The main button opens WhatsApp directly, as on About, How payment works, Contact and in the footer. |
| Problem | The lead list shows only part of the demand. |
| Why it matters | You cannot tell which pages bring customers. |
| Effect on the user | None. |
| Effect on the business | No count of these contacts. |
| Do this | Keep WhatsApp, but offer the trip enquiry first with the route filled in. At least give each message its page name. |

<a id="rte-03"></a>

#### RTE-03. Times are one long line of digits

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | All eight route pages. Source: [RoutePage.jsx:37](../frontend/bhumi-holiday/src/pages/RoutePage.jsx#L37) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/route-phone.jpg) |
| Today | "00:50, 07:05, 09:10, 11:10, 17:40, 19:35, 21:15, 21:55" in one cell, three lines on a phone. |
| Problem | Hard to scan for "after work". |
| Why it matters | The table is the most useful part of these pages. |
| Effect on the user | Slow reading. |
| Effect on the business | Less use of good content. |
| Do this | Group by morning, afternoon, evening and night. |


### 6.6 Contact, payment and legal pages

**Keep:** the six payment steps, "check it with the airline", and the clear "we have no others".

<a id="pay-01"></a>

#### PAY-01. The warning comes after the account numbers

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | /contact. Source: [ContactPage.jsx:349](../frontend/bhumi-holiday/src/pages/ContactPage.jsx#L349) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-page.jpg) |
| Today | "Do not transfer to any other account" stands below both bank cards. The rule about the account name is on two other pages. |
| Problem | People copy first and read later. |
| Why it matters | Fraud by changed account details is the main risk in this business model. |
| Effect on the user | Could pay a wrong account. |
| Effect on the business | Loss and blame. |
| Do this | Put two lines above the cards: the name must be BHUMI HOLIDAYS, and if anyone sends other details, call this number. |

<a id="pay-02"></a>

#### PAY-02. Bank details have no page of their own

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /contact#bank-details. Source: [ContactPage.jsx:328](../frontend/bhumi-holiday/src/pages/ContactPage.jsx#L328) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-page.jpg) |
| Today | They sit under a contact form. The footer lists them under Services. |
| Problem | Staff and customers need one short address to check. |
| Why it matters | Payment confidence deserves its own place. |
| Effect on the user | Scrolls past a form while holding money. |
| Effect on the business | More "is this your account?" calls. |
| Do this | Create `/bank-details` with the accounts, the two checks and the phone number. Keep the old anchor working. |

<a id="pay-03"></a>

#### PAY-03. Nobody tells customers to add their enquiry number

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /how-payment-works, /contact. Source: [PaymentPage.jsx:34](../frontend/bhumi-holiday/src/pages/PaymentPage.jsx#L34) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/payment-page.jpg) |
| Today | The steps ask for a screenshot on WhatsApp, but not for a reference in the transfer. |
| Problem | The bank statement then shows a name and an amount only. |
| Why it matters | Matching by hand takes time and invites mistakes. |
| Effect on the user | Waits longer for the ticket. |
| Effect on the business | Slow verification. |
| Do this | Add to step 3: "Write your enquiry number in the remarks." Add a copy button for it on the confirmation. |

<a id="con-01"></a>

#### CON-01. The page does not say whether you are open now

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /contact, /about. Source: [constants.js:47](../frontend/bhumi-holiday/src/utils/constants.js#L47) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-page.jpg) |
| Today | Three rows of hours, and no current state. Holidays set by the admin are not listed. |
| Problem | The code already works this out for the reply promise. |
| Why it matters | It is the first question before a call. |
| Effect on the user | Calls a closed office. |
| Effect on the business | Missed calls. |
| Do this | Show "Open now, until 8:00 pm" beside the phone number, and the next holiday when there is one. |

<a id="con-03"></a>

#### CON-03. No map, directions or photo of the office

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Optional enhancement |
| Where | /contact, /about. Source: [ContactPage.jsx:321](../frontend/bhumi-holiday/src/pages/ContactPage.jsx#L321) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-page.jpg) |
| Today | The address is a block of text with landmarks. |
| Problem | A real office is your best proof, and it is invisible. |
| Why it matters | Large portals cannot show this. |
| Effect on the user | Cannot picture a visit. |
| Effect on the business | Unused advantage. |
| Do this | Add a photo of the entrance and a directions link, once the Google listing is open again. |

<a id="leg-01"></a>

#### LEG-01. The privacy policy names two services that the site no longer matches

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | /privacy. Source: [PrivacyPage.jsx:56](../frontend/bhumi-holiday/src/pages/PrivacyPage.jsx#L56) |
| Evidence | Read in the code, not tested |
| Today | It says icons load from Cloudflare. They are part of the site now. It names OpenAI, while the default model is your own (spec 18.2, question 12). |
| Problem | A legal text must match what happens. |
| Why it matters | Accuracy is the point of the page. |
| Effect on the user | None visible. |
| Effect on the business | Legal risk. |
| Do this | Remove Cloudflare. Name the model provider that really runs. |

<a id="con-02"></a>

#### CON-02. "Call or WhatsApp" only calls

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | /contact. Source: [ContactPage.jsx:316](../frontend/bhumi-holiday/src/pages/ContactPage.jsx#L316) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-page.jpg) |
| Today | One link with two promises. It opens the phone. |
| Problem | The label is half wrong. |
| Why it matters | Small mismatches add up on a trust page. |
| Effect on the user | Unexpected call screen. |
| Effect on the business | None measurable. |
| Do this | Two links: "Call" and "WhatsApp". |

<a id="nf-01"></a>

#### NF-01. The 404 page offers no human

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | Any wrong address. Source: [NotFound.jsx:25](../frontend/bhumi-holiday/src/pages/NotFound.jsx#L25) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/not-found.jpg) |
| Today | Two buttons: home and search. |
| Problem | Someone with a broken link may be looking for a quote or a payment page. |
| Why it matters | This business answers people. |
| Effect on the user | Gives up. |
| Effect on the business | Small loss. |
| Do this | Add "Check my quote" and the phone number. |


### 6.7 Package template (not published)

The template is complete and refuses to publish empty fields. That is a good safeguard. Two remarks for later: the button says "Check my quote" although the visitor has no quote yet, so "Ask about this trip" fits better. It also has no place for a photo, which a package needs more than any other page.

### 6.8 Header, footer and messages

<a id="nav-01"></a>

#### NAV-01. The trust pages are missing from the desktop menu

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | All public pages. Source: [Navbar.jsx:100](../frontend/bhumi-holiday/src/components/Navbar.jsx#L100) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-desktop.jpg) |
| Today | Desktop shows Services and How it works, which are parts of the home page. About and How payment works are only in the footer and the phone menu. |
| Problem | The two menus hold different things. |
| Why it matters | These pages carry the best arguments against doubt. |
| Effect on the user | Does not know they exist. |
| Effect on the business | Good content without readers. |
| Do this | Use one list everywhere: Flights, Check my quote, Group trips, How payment works, About, Contact. |

<a id="nav-02"></a>

#### NAV-02. There is no phone number in the header

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | All public pages. Source: [Navbar.jsx:117](../frontend/bhumi-holiday/src/components/Navbar.jsx#L117) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-phone.jpg) |
| Today | The place next to the menu holds a dark mode switch. The phone menu has no number either. |
| Problem | Speaking to a person is the product. |
| Why it matters | TravelTriangle, the closest model, shows its number at the top of every page. |
| Effect on the user | Has to scroll to the footer to call. |
| Effect on the business | Fewer calls. |
| Do this | Show the number on desktop and a call button on phones. Move dark mode to the footer. |

<a id="nav-03"></a>

#### NAV-03. The footer is longer than the page above it

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Visual design |
| Where | All public pages on phones. Source: [Footer.jsx:20](../frontend/bhumi-holiday/src/components/Footer.jsx#L20) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/search-phone-full.jpg) |
| Today | 1,391 px high with 29 links at 390 px wide. It fills 65% of `/search`, 67% of `/login` and 73% of the 404 page. |
| Problem | On phones it is 1.6 screens of links, mostly repeated. |
| Why it matters | Long footers hide the address and phone at their end. |
| Effect on the user | Endless scrolling. |
| Effect on the business | Important links get lost. |
| Do this | On phones keep contact, bank details, legal and agent login. Put routes behind one link. |

<a id="nav-05"></a>

#### NAV-05. Messages cover the logo and menu, and pile up

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Visual design |
| Where | All pages on phones. Source: [AppRoot.jsx:28](../frontend/bhumi-holiday/src/AppRoot.jsx#L28) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-account-exists.jpg) |
| Today | Up to three toasts lie over the header during signup. They repeat what the page shows. |
| Problem | "OTP sent!" appears while the code field is already open. |
| Why it matters | A message should add something. |
| Effect on the user | Blocked menu, noise. |
| Effect on the business | None measurable. |
| Do this | Use toasts only for results that are not visible. Show one at a time, at the bottom on phones. |

<a id="nav-04"></a>

#### NAV-04. Security icons and badges prove nothing

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | Footer, /login. Source: [Footer.jsx:139](../frontend/bhumi-holiday/src/components/Footer.jsx#L139) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/login-code.jpg) |
| Today | A shield and a lock without text in the footer. "Secure login", "OTP verified" and "Private" before anything was verified. |
| Problem | Empty badges are a habit of sites that need to look safe. |
| Why it matters | Real proof exists: account name, office, GST number. |
| Effect on the user | Ignored, or distrusted. |
| Effect on the business | Weakens real trust signals. |
| Do this | Remove them, and "Made with ♥ in India". |


### 6.9 Brand and trust

<a id="tru-01"></a>

#### TRU-01. Google says the business is permanently closed

| | |
|---|---|
| Severity, effort | **Critical**, Small |
| Type | Business decision |
| Where | Google Maps listing. Source: [constants.js:22](../frontend/bhumi-holiday/src/utils/constants.js#L22) |
| Evidence | Seen on the live site or the public web |
| Today | On 1 January 2027 the listing at the office address shows "Permanently closed", with 5.0 from 4 reviews. |
| Problem | The website asks strangers to check the business before they pay, and the first place they check says it no longer exists. |
| Why it matters | It contradicts every trust message on the site. |
| Effect on the user | A careful customer stops here. |
| Effect on the business | Lost enquiries that the site can never see or count. |
| Do this | Claim the listing, mark it open, and correct hours and phone. Then fill in `reviewsUrl` so the footer links to the reviews. |

<a id="tru-02"></a>

#### TRU-02. No person, photo, GST number, founding year or review anywhere

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Business decision |
| Where | /, /about. Source: [TrustSection.jsx:11](../frontend/bhumi-holiday/src/components/TrustSection.jsx#L11) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | The trust section exists in code but shows nothing, because all its values are empty. |
| Problem | "Who you are dealing with" on About lists an address, a phone number and an email, but no person. |
| Why it matters | The business asks for bank transfers to a company the visitor has never met. |
| Effect on the user | No reason to believe a human answers. |
| Effect on the business | This is the largest gap between what you sell (people) and what you show (forms). |
| Do this | Fill in owner name, role, photo, founding year and GST number. Add reviews only with permission. Place the block directly under the enquiry form. |

<a id="brd-01"></a>

#### BRD-01. The logo and the website belong to two companies

| | |
|---|---|
| Severity, effort | **High**, Large |
| Type | Visual design |
| Where | Every page. Source: [tailwind.config.js:11](../frontend/bhumi-holiday/tailwind.config.js#L11) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-desktop.jpg) |
| Today | The logo is a ship with three brown sails (#3C2420, #6C483C, #9C6448). The site is blue with sky gradients. |
| Problem | "Bhumi" means earth. The brand has a colour of its own, and the site does not use it. |
| Why it matters | Blue is also the colour of MakeMyTrip, Cleartrip, Booking.com and Skyscanner. |
| Effect on the user | Nothing to remember. |
| Effect on the business | Looks like a small copy of a portal. |
| Do this | Build the palette from the logo. All three directions show how, and direction 2 keeps the blue on purpose. |

<a id="brd-03"></a>

#### BRD-03. Most text is too small for older customers

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Visual design |
| Where | All public pages. Source: [index.css:51](../frontend/bhumi-holiday/src/index.css#L51) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/payment-page.jpg) |
| Today | On phones, 79% to 92% of the words on the seven pages measured are 14 px or smaller. Help text is 12 px. |
| Problem | Hallmark asks for 16 px. Travel agencies serve many older people. |
| Why it matters | The explanations about payment are set smallest. |
| Effect on the user | Pinches to zoom. |
| Effect on the business | Calls about things the page explains. |
| Do this | 16 px for text, 14 px at least for labels. |

<a id="brd-02"></a>

#### BRD-02. Five decorative layers lie behind the hero

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Visual design |
| Where | /. Source: [LandingPage.jsx:77](../frontend/bhumi-holiday/src/pages/LandingPage.jsx#L77) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-desktop.jpg) |
| Today | Gradient, grid, two blurred lights, a floating plane and a wave. |
| Problem | None of them says anything about travel or about you. |
| Why it matters | Hallmark gates 2a and 29: decoration that fills a place where proof belongs. |
| Effect on the user | Feels like a template. |
| Effect on the business | Weaker trust. |
| Do this | One flat colour. Use the space for a photo of the office or an example quote. |

<a id="brd-04"></a>

#### BRD-04. Green, amber and red mean too many things

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Visual design |
| Where | All pages. Source: [index.css:108](../frontend/bhumi-holiday/src/index.css#L108) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/results-phone.jpg) |
| Today | Green is price, non-stop, coupon, success and WhatsApp. Red is an error and "Save ₹314". |
| Problem | A colour with five meanings has none. |
| Why it matters | Status must be clear in the work areas. |
| Effect on the user | A saving looks like a warning. |
| Effect on the business | None measurable. |
| Do this | One meaning each: green for done, amber for waiting, red for errors. Prices in the text colour. |

<a id="brd-05"></a>

#### BRD-05. Corners, labels and weights follow no rule

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Visual design |
| Where | All pages. Source: [index.css:38](../frontend/bhumi-holiday/src/index.css#L38) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-full.jpg) |
| Today | Five corner sizes, capital labels in the flight search and normal ones elsewhere, five font weights, and five styles that nothing uses. |
| Problem | Hallmark's linter reported 99 failures in 67 files. About a quarter repeat one pattern (`transition: all`), and at least ten are false alarms. |
| Why it matters | Each new page adds another variation. |
| Effect on the user | Slight disorder. |
| Effect on the business | Slower changes. |
| Do this | Adopt the small system in section 19. |

<a id="brd-06"></a>

#### BRD-06. A full blue screen appears before every work area

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /admin, /agent. Source: [LoadingScreen.jsx:3](../frontend/bhumi-holiday/src/components/LoadingScreen.jsx#L3) |
| Evidence | Read in the code, not tested |
| Today | Opening admin or agent pages shows a blue screen with a bouncing plane until access is checked. |
| Problem | It is heavier than the page that follows. |
| Why it matters | Work tools should appear quietly. |
| Effect on the user | A flash many times a day. |
| Effect on the business | None measurable. |
| Do this | Show the page frame at once, with a quiet line for loading. |


### 6.10 WhatsApp

Forms that save a lead first, and a fallback without a number when saving fails, are exactly right.

<a id="wa-01"></a>

#### WA-01. The WhatsApp button covers the copy button of the account number

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | /contact, on phones. Source: [FloatingWhatsApp.jsx:34](../frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx#L34) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/whatsapp-over-bank-details.jpg) |
| Today | At 390 px the green bubble sits exactly on the copy buttons for account number, IFSC and UPI ID while scrolling. |
| Problem | The bubble only avoids fields and buttons inside a `<form>` or marked `data-avoid-fab`. Bank details are neither. |
| Why it matters | This is the moment of payment, where a mistyped digit is most costly. |
| Effect on the user | The customer taps Copy and WhatsApp opens instead. |
| Effect on the business | Wrong transfers and payment questions for the team. |
| Do this | Mark the bank cards, ticket buttons and coupon buttons with `data-avoid-fab`. Better: avoid every button and link in `main`. |

<a id="wa-02"></a>

#### WA-02. It also covers ticket downloads and the main coupon button

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | /dashboard, /coupon-success, / on phones. Source: [FloatingWhatsApp.jsx:34](../frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx#L34) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/whatsapp-over-ticket.jpg) |
| Today | It lies over Download in the trip lists, over "Search flights" on the coupon page, and over the end of route tiles on the home page. |
| Problem | Same cause as WA-01. |
| Why it matters | Spec 7.4 promises that it hides over buttons of a form, so other buttons were missed. |
| Effect on the user | Missed taps at the airport. |
| Effect on the business | Extra support messages. |
| Do this | Same fix as WA-01. Add a test that scrolls each page and fails on any overlap. |

<a id="wa-03"></a>

#### WA-03. "General enquiry" opens an empty chat

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Functional defect |
| Where | All public pages. Source: [FloatingWhatsApp.jsx:28](../frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx#L28) |
| Evidence | Read in the code, not tested |
| Today | Domestic and international start with a prepared message. General starts with nothing. The dashboard link too. |
| Problem | `WA_MSG_GENERAL` exists and is used elsewhere. |
| Why it matters | The first line is the hardest to write. |
| Effect on the user | Stares at an empty field. |
| Effect on the business | Chats without context. |
| Do this | Use the prepared message, and add the page name. |

<a id="wa-04"></a>

#### WA-04. The bubble pulses all the time in colours from nowhere

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | All public pages. Source: [FloatingWhatsApp.jsx:173](../frontend/bhumi-holiday/src/components/FloatingWhatsApp.jsx#L173) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-phone.jpg) |
| Today | A ring pulses without end. The logo is white on light green (1.98:1). One option is purple. |
| Problem | Motion without news. WCAG 1.4.11 asks for 3:1, though brand logos are exempt. |
| Why it matters | It pulls attention from the form. |
| Effect on the user | Distraction. |
| Effect on the business | None measurable. |
| Do this | Stop the pulse. Use your dark green and one colour for all three options. |


### 6.11 Internal tools

They were reviewed apart from the website. No real passport, voucher or customer was used.

<a id="tool-01"></a>

#### TOOL-01. A password is written into a page in the repository

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | frontend/offer_admin.html. Source: [offer_admin.html:550](../frontend/offer_admin.html#L550) |
| Evidence | Read in the code, not tested |
| Today | The user name and password of the offers tool are plain text in the page's code. The page is not on the live site. |
| Problem | Anyone with the repository can read them. The real check is on the server (spec 12.3). |
| Why it matters | A false sense of protection. |
| Effect on the user | None. |
| Effect on the business | A risk if the password is used elsewhere. |
| Do this | Remove it, change the password wherever it was reused, and use the normal sign-in. |

<a id="tool-02"></a>

#### TOOL-02. Five internal tools have five designs

| | |
|---|---|
| Severity, effort | **Low**, Medium |
| Type | Visual design |
| Where | Internal tools. Source: [quote-modern.html:6](../frontend/bhumi-holiday/public/wdedxwdg79kpipecqmxyzks3d2zn/quote-modern.html#L6) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/internal-tools.jpg) |
| Today | Purple gradient, plain HTML titled "Document", dark login and two others. The passport scanner and the ticket form of the quote tool do not work on the live site (spec 12). |
| Problem | Staff relearn each one. A broken tool looks like a user error. |
| Why it matters | They are used for real quotes. |
| Effect on the user | Slower work. |
| Effect on the business | Mistakes in quotes. |
| Do this | Retire the older search tool. State on each page what does not work. Move the quote tool into the admin area later. |


---

## 7. Customer conversion analysis

There are no visitor numbers in this report, because none were available. The table shows where people can drop out, not how many do.

| Step | Where people hesitate | Fix |
|---|---|---|
| Arrive | "Is this for me, if I have no quote?" | [HOM-02](#hom-02) |
| Choose | Two forms, no guidance | [HOM-01](#hom-01) |
| Search | Silence while loading. No way on after a failure | [SRCH-05](#srch-05), [SRCH-03](#srch-03) |
| Compare | Conditions too far down. Coupon prices that do not add up | [SRCH-01](#srch-01), [SRCH-02](#srch-02) |
| Ask | WhatsApp logo on a form button. Back loses the page | [SRCH-06](#srch-06), [SRCH-04](#srch-04) |
| Fill in | Service not asked. Email required on Contact | [ENQ-03](#enq-03), [ENQ-06](#enq-06) |
| Confirm | Number easy to lose. Quote not attached | [ENQ-02](#enq-02), [ENQ-01](#enq-01) |
| Pay | Button over the account number. Warning below it | [WA-01](#wa-01), [PAY-01](#pay-01) |

**Interactions needed today**

| Form | Required | Optional | Steps |
|---|---|---|---|
| Trip enquiry | Quote yes or no, from (filled in), to, month, name, number, tick | 1 or 2 | 2 |
| Flight enquiry | Name, number | 0 | 1 |
| Group quote | Occasion, travellers, from (filled in), to, 1 or 2 dates, name, number | Notes | 1 |
| Contact | Name, email, phone, message | Subject | 1 |

**Your rules, checked**

| Rule | Result |
|---|---|
| The lead is saved before WhatsApp | Kept in all four forms. Broken by "Copy the message instead" ([ENQ-04](#enq-04)) |
| ENQ number only after saving | Kept |
| WhatsApp fallback when saving fails | Kept, without a number |
| Office hours and reply settings | Kept in forms. The hero shows a fixed text ([HOM-03](#hom-03)) |
| No time promise without settings | Kept: the page said "We reply on WhatsApp" |
| No billing details in WhatsApp | Kept |

### Enquiry issues

<a id="enq-01"></a>

#### ENQ-01. The quote itself cannot be sent with the enquiry

| | |
|---|---|
| Severity, effort | **High**, Large |
| Type | Business decision |
| Where | /, /check-my-quote. Source: [LeadResult.jsx:51](../frontend/bhumi-holiday/src/components/LeadResult.jsx#L51) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/enquiry-saved.jpg) |
| Today | The form asks about a quote, saves the lead, then asks the visitor to attach the file in WhatsApp. |
| Problem | The one document the service needs arrives last, or never. |
| Why it matters | "Check my quote" is the main action of the whole site. |
| Effect on the user | An extra step at the moment of relief. |
| Effect on the business | The team answers a lead it cannot check. |
| Do this | Let people add a photo or PDF in step 1, stored with the lead. Needs approval for storage, the privacy text and a retention rule. |

<a id="enq-02"></a>

#### ENQ-02. The confirmation is easy to lose

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | All forms. Source: [LeadResult.jsx:40](../frontend/bhumi-holiday/src/components/LeadResult.jsx#L40) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/enquiry-saved.jpg) |
| Today | The number is shown once. There is no copy button, and nothing is sent to the customer. |
| Problem | A closed tab means the number is gone. My trips does not list enquiries. |
| Why it matters | The number is the only proof that the enquiry arrived. |
| Effect on the user | "Did it work?" |
| Effect on the business | Duplicate enquiries. |
| Do this | Add "Copy number" and "Save this page". Say "We have your number, so you do not need to keep this." Consider an email when an address is given. |

<a id="enq-03"></a>

#### ENQ-03. The trip form never asks what is needed

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /, /check-my-quote. Source: [EnquiryForm.jsx:20](../frontend/bhumi-holiday/src/components/EnquiryForm.jsx#L20) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-phone.jpg) |
| Today | There is no choice of flight, hotel or package. The Hotels card links to the same form without saying so. |
| Problem | A hotel customer fills in "Travelling from". |
| Why it matters | The team has to ask before it can work. |
| Effect on the user | "Is this the right form?" |
| Effect on the business | A slower first answer. |
| Do this | Add one row of choices: Flights, Hotel, Package. Each service card opens the form with its choice made. |

<a id="enq-04"></a>

#### ENQ-04. "Copy the message instead" saves no lead

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /search, enquiry dialog. Source: [FlightSearch.jsx:83](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L83) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/enquiry-dialog.jpg) |
| Today | The button asks for name and number, copies the text, and sends nothing to the server. |
| Problem | It breaks the rule "save the lead before WhatsApp". |
| Why it matters | The visitor has given their details and believes you have them. |
| Effect on the user | Waits for a reply that never comes. |
| Effect on the business | A lost lead with a known fare. |
| Do this | Save the lead first, then copy. Or remove the button: the dialog already has a WhatsApp step. |

<a id="enq-05"></a>

#### ENQ-05. Four forms, two ways to ask for permission

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | /, /search, /group-booking, /contact. Source: [enquiry.js:7](../frontend/bhumi-holiday/src/utils/enquiry.js#L7) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/home-phone.jpg) |
| Today | The trip form needs a tick. The other three show a sentence next to the button. |
| Problem | Same company, same purpose, different rule. |
| Why it matters | Either the tick is needed everywhere or nowhere. |
| Effect on the user | One more field for some visitors. |
| Effect on the business | Mixed records of consent. |
| Do this | Choose one way with a legal adviser and use it in all four forms. |

<a id="enq-06"></a>

#### ENQ-06. The contact form needs more than the enquiry does

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /contact. Source: [ContactPage.jsx:152](../frontend/bhumi-holiday/src/pages/ContactPage.jsx#L152) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/contact-errors-phone.jpg) |
| Today | Name, email, phone and message are required. The reply comes on WhatsApp. |
| Problem | The trip form works without an email. |
| Why it matters | Each required field costs some visitors. |
| Effect on the user | Typing an email that is not used for the answer. |
| Effect on the business | Fewer messages. |
| Do this | Make email optional. Put the phone number before it. |

<a id="enq-07"></a>

#### ENQ-07. The flight message reads like a printout

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | WhatsApp. Source: [whatsappMessage.js:34](../frontend/bhumi-holiday/src/utils/whatsappMessage.js#L34) |
| Evidence | Rendered and tested locally with made-up data |
| Today | About 20 lines with capital headings and dashed rules, including "Coupon code: None" and the same price twice. |
| Problem | It is the customer's own message, but nobody writes like that. |
| Why it matters | It is the first line of a personal conversation. |
| Effect on the user | Feels like a system, not a person. |
| Effect on the business | Harder to scan for the team. |
| Do this | Use five short lines: number, flight, date and time, travellers, total. Leave out empty values. |

<a id="enq-08"></a>

#### ENQ-08. Three fields point to help text that does not exist

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Functional defect |
| Where | /, /check-my-quote. Source: [EnquiryForm.jsx:134](../frontend/bhumi-holiday/src/components/EnquiryForm.jsx#L134) |
| Evidence | Rendered and tested locally with made-up data |
| Today | From, Destination and Month refer to ids that are not on the page. |
| Problem | The attribute is always set, also without help text. |
| Why it matters | Screen readers look for text and find none. |
| Effect on the user | No effect for most people. |
| Effect on the business | None. |
| Do this | Set it only when there is help or an error. |


### Ten visitors

These are walk-throughs of the rendered pages, not tests with real people.

| Visitor | Expects | Hesitates or leaves | Next obvious action should be |
|---|---|---|---|
| First-time customer | To be told what to do | Two forms ([HOM-01](#hom-01)), codes like NMI ([SRCH-13](#srch-13)) | Choose: flight, quote or group |
| Has a quote to compare | To upload it | Attach it later in WhatsApp ([ENQ-01](#enq-01)) | Add the file, get a number |
| Price-conscious traveller | The lowest fare and its conditions | Conditions at the end ([SRCH-01](#srch-01)) | "Ask for this fare" |
| Family going abroad | Options and a price idea | WhatsApp only, no trace ([SRCH-17](#srch-17)) | Saved enquiry with the trip filled in |
| Looks for a train | To see trains named | Nothing, while the setting is off | "We do not book trains at the moment", or the tick box |
| Wedding organiser | One contact and one quote | Tips too late ([GRP-02](#grp-02)) | One form with the tips in it |
| Older person on a phone | Large text and a number to call | 14 px text ([BRD-03](#brd-03)), no number at the top ([NAV-02](#nav-02)) | "Call us" |
| At the airport | PNR and ticket at once | Greeting first, small PNR ([TRV-01](#trv-01)), late flight gone ([TRV-02](#trv-02)) | Copy PNR, open ticket |
| Agent with many requests | A list to work through | No search, no priority ([AGT-01](#agt-01)) | Pay the confirmed ones |
| Admin with many leads | The most urgent first | Newest first, two per screen ([ADM-03](#adm-03), [ADM-01](#adm-01)) | Answer the longest wait |

---

## 8. Traveller experience

![My trips on a phone](screenshots/trips-phone.jpg)

**Keep:** the three check-in states. They are the best idea in the product. The calendar reminder, the airline links and "Get help with this trip" with PNR in the message are excellent.

| State | Result |
|---|---|
| More than 48 hours | Says when check-in opens, and offers a reminder. Good |
| 48 hours to 1 hour | Green box with a link to the airline. Good |
| Less than 1 hour | "Go to the airline's counter". Good |
| After planned departure | Trip disappears from the top ([TRV-02](#trv-02)) |

### Should signup ask for a PAN?

**Not for travellers, in my view.** The account shows tickets. It makes no invoices, and the spec says invoices are written elsewhere. Asking for a tax number before showing any benefit costs signups and gives you sensitive data to protect. Ask when an invoice is needed. This changes a business rule, so it is listed for your approval ([AUTH-01](#auth-01)).

<a id="auth-01"></a>

#### AUTH-01. Travellers must give PAN and address to see a ticket

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Business decision |
| Where | /signup, step 4. Source: [Signup.jsx:103](../frontend/bhumi-holiday/src/pages/Signup.jsx#L103) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-billing.jpg) |
| Today | Four steps. The last needs a PAN and a billing address. The account shows trips and tickets. |
| Problem | PAN is a tax number. A person who wants to download a ticket sees no reason for it. |
| Why it matters | The page explains invoices, but no invoice is made here (spec 17). |
| Effect on the user | Stops at step 4, or types a false PAN. |
| Effect on the business | Fewer accounts, and sensitive data you must protect. |
| Do this | Ask for it only when an invoice is needed. Keep the field in the account as optional. Needs approval. |

<a id="auth-02"></a>

#### AUTH-02. "This account already exists" comes after all the work

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Functional defect |
| Where | /signup, step 4. Source: [Signup.jsx:150](../frontend/bhumi-holiday/src/pages/Signup.jsx#L150) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-account-exists.jpg) |
| Today | After email, code, profile, PAN and address, a toast says that the account exists. |
| Problem | The server knows this after step 2, when the email is proved. |
| Why it matters | The message disappears and the form stays as it was. |
| Effect on the user | Four wasted steps, and a PAN given for nothing. |
| Effect on the business | Annoyed existing customers. |
| Do this | After the code, sign them in: "You already have an account. We signed you in." |

<a id="trv-01"></a>

#### TRV-01. The booking code is small and far down

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /dashboard, on phones. Source: [MyTrips.jsx:90](../frontend/bhumi-holiday/src/components/MyTrips.jsx#L90) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-phone.jpg) |
| Today | A 256 px greeting comes first. The PNR is 14 px type at 505 px, without a copy button. The ticket button follows at 715 px. |
| Problem | At the airport, this is the only thing that matters. |
| Why it matters | A greeting with a waving hand gets more space than the booking. |
| Effect on the user | Zooms in at the check-in desk. |
| Effect on the business | Calls for help from the airport. |
| Do this | Start the page with the trip. Show the PNR at 40 px or more with "Copy", then "Open ticket". See the app screens file. |

<a id="trv-02"></a>

#### TRV-02. A delayed flight disappears from the top

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | /dashboard. Source: [tripUtils.js:84](../frontend/bhumi-holiday/src/utils/tripUtils.js#L84) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-delayed-flight.jpg) |
| Today | Ten minutes after the planned departure the page says "No upcoming trip." and moves the ticket to "Past trips". |
| Problem | It compares with the planned time only. Flights are often late. |
| Why it matters | The traveller is still at the gate. |
| Effect on the user | Panic: "Is my flight gone?" |
| Effect on the business | Calls at the worst moment. |
| Do this | Keep a trip on top until 6 hours after the planned arrival. Show "Planned departure was 5:03 pm. Check the airport screens." |

<a id="auth-03"></a>

#### AUTH-03. A correct code is reported as an error

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /login. Source: [AuthContext.jsx:177](../frontend/bhumi-holiday/src/store/AuthContext.jsx#L177) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/login-no-account.jpg) |
| Today | Someone without an account enters the right code. Under the code field it says "No account with this email." |
| Problem | The email has just been proved, but the person has to start again and ask for a second code. |
| Why it matters | The mistake looks like a wrong code. |
| Effect on the user | Tries the code again. |
| Effect on the business | Lost signups. |
| Do this | Say "Your email is confirmed. There is no account yet", and continue straight to the name field. |

<a id="auth-05"></a>

#### AUTH-05. Signup accepts a phone number that cannot exist

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /signup, step 3. Source: [Signup.jsx:89](../frontend/bhumi-holiday/src/pages/Signup.jsx#L89) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-billing.jpg) |
| Today | 1234567890 was accepted. All enquiry forms refuse it. |
| Problem | Signup has its own, weaker rule. |
| Why it matters | This number fills in the enquiry form later, where it is then refused. |
| Effect on the user | A later error about an old mistake. |
| Effect on the business | Customers you cannot reach. |
| Do this | Use `phoneDigits` as in the other forms. |

<a id="auth-06"></a>

#### AUTH-06. Signup asks for the name twice

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | /signup, step 3. Source: [Signup.jsx:311](../frontend/bhumi-holiday/src/pages/Signup.jsx#L311) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-profile.jpg) |
| Today | First name, last name, then a required "Company or full name". |
| Problem | Private travellers repeat themselves. |
| Why it matters | A required field without a reason. |
| Effect on the user | "What do they want here?" |
| Effect on the business | One more place to stop. |
| Do this | Make it "Company (optional)". |

<a id="trv-03"></a>

#### TRV-03. The next trip names only the destination

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /dashboard. Source: [MyTrips.jsx:78](../frontend/bhumi-holiday/src/components/MyTrips.jsx#L78) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-phone.jpg) |
| Today | "Mumbai" as the title. Departure city, airport codes and terminal are missing. |
| Problem | With a return trip, two cards look alike. |
| Why it matters | Mumbai has two airports. |
| Effect on the user | Checks the PDF for basics. |
| Effect on the business | Support messages. |
| Do this | Write "Ahmedabad (AMD) to Mumbai (BOM)". The data is there. The terminal is not saved today. |

<a id="trv-04"></a>

#### TRV-04. Nothing explains where enquiries went

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /dashboard without tickets. Source: [MyTrips.jsx:221](../frontend/bhumi-holiday/src/components/MyTrips.jsx#L221) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-empty.jpg) |
| Today | "No trips yet", with three links to the same search on one screen. |
| Problem | Customers who sent an enquiry expect to find it here (spec 17: not in the product). |
| Why it matters | Silence looks like a lost enquiry. |
| Effect on the user | "They have not received it." |
| Effect on the business | Duplicate enquiries. |
| Do this | Add: "Sent an enquiry? We answer on WhatsApp. It does not show here." Keep one search button. |

<a id="trv-05"></a>

#### TRV-05. The coupon is the loudest thing on the page

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Visual design |
| Where | /dashboard. Source: [CouponCard.jsx:69](../frontend/bhumi-holiday/src/components/CouponCard.jsx#L69) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-phone.jpg) |
| Today | A large gradient card with pattern and code, "Applied" twice, and "Your exclusive coupon". |
| Problem | It is bigger than the trip. |
| Why it matters | A ticket page that sells looks cheap. |
| Effect on the user | Distraction. |
| Effect on the business | Trains people to wait for discounts. |
| Do this | Make it one line in the account menu or search form. |

<a id="cpn-01"></a>

#### CPN-01. Customers without a coupon are congratulated on "N/A"

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /coupon-success. Source: [CouponSuccess.jsx:69](../frontend/bhumi-holiday/src/pages/CouponSuccess.jsx#L69) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/coupon-not-available.jpg) |
| Today | "Welcome! Your exclusive coupon is ready to use. Flat discount. N/A", with confetti. |
| Problem | The page does not check whether a coupon exists. No page links to it (spec 18.2, question 13). |
| Why it matters | It looks broken to anyone with an old link. |
| Effect on the user | Copies "N/A" into the search. |
| Effect on the business | Embarrassing. |
| Do this | Retire the page and send people to My trips. Needs your decision. |

<a id="auth-04"></a>

#### AUTH-04. One thing has four names

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | /login, /signup, /agent/apply. Source: [Login.jsx:145](../frontend/bhumi-holiday/src/pages/Login.jsx#L145) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/login-code.jpg) |
| Today | "OTP", "one-time password", "code" and "verification code" on the same path. |
| Problem | Agents see "Send code", travellers "Send OTP". |
| Why it matters | One word is easier for everyone. |
| Effect on the user | Small doubt. |
| Effect on the business | None measurable. |
| Do this | Use "code" everywhere. Say once: "the 6-digit code from our email (OTP)". |

<a id="auth-07"></a>

#### AUTH-07. The examples are John Doe and a rocket

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /signup. Source: [Signup.jsx:295](../frontend/bhumi-holiday/src/pages/Signup.jsx#L295) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/signup-profile.jpg) |
| Today | "John", "Doe" and a rocket icon on "Create account". |
| Problem | Template leftovers on a site for Gujarat. |
| Why it matters | Small things show whether a person cared. |
| Effect on the user | Feels generic. |
| Effect on the business | Weaker brand. |
| Do this | No name examples at all. Plain button text. |

<a id="trv-06"></a>

#### TRV-06. A sales condition stands next to finished trips

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /dashboard. Source: [Dashboard.jsx:125](../frontend/bhumi-holiday/src/pages/Dashboard.jsx#L125) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/trips-phone.jpg) |
| Today | A heavy blue card titled "Note" explains separate PNRs for new bookings. |
| Problem | It is missing where it is needed (SRCH-01) and shown where it is not. |
| Why it matters | Right words, wrong place. |
| Effect on the user | Confusion about the own ticket. |
| Effect on the business | None. |
| Do this | Remove it here. Keep phone and WhatsApp as plain links. |


---

## 9. Agent experience

![Agent requests](screenshots/agent-requests.jpg)

**Keep:** the price line "Normal ₹3,149, less ₹157 (SURAT5)", the reason when there is no discount, the payment steps on a confirmed request, and the earlier prices.

| Status | Is it clear? | What is missing |
|---|---|---|
| Sent | Yes, with a deadline | "Waiting for us" is your point of view. "Waiting for Bhumi" is clearer |
| Confirmed | Yes, with two steps | Account and reference on the card ([AGT-06](#agt-06)) |
| Issued | Yes, PNR and ticket | Nothing |
| Cancelled | Label only | Who cancelled it, and a new search ([AGT-05](#agt-05)) |
| Expired | Label only | Why, and a new search ([AGT-05](#agt-05)) |

The area is calm and has little decoration. It was built for a few requests, not for daily volume.

<a id="agt-01"></a>

#### AGT-01. My enquiries cannot be searched or filtered

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /agent/enquiries. Source: [AgentBookings.jsx:24](../frontend/bhumi-holiday/src/pages/agent/AgentBookings.jsx#L24) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-requests.jpg) |
| Today | Long cards in order of date, 20 per page. No search, no status filter. |
| Problem | Requests that wait for the agent's payment look like finished ones. |
| Why it matters | Agents work with many passengers a day. |
| Effect on the user | Scrolls to find one name. |
| Effect on the business | Slow payments, repeated questions. |
| Do this | Use a table with search by number, passenger and city. Put "Fare confirmed" first. See the app screens file. |

<a id="agt-02"></a>

#### AGT-02. A request is called enquiry, request and booking

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | Whole agent area. Source: [AgentHome.jsx:176](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx#L176) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-results.jpg) |
| Today | "Book this flight" opens "Check your request", which appears in "My enquiries" with an AGT number. |
| Problem | The button promises a booking. Nothing is booked. |
| Why it matters | The difference between request, confirmed fare and issued ticket is the core of this workflow. |
| Effect on the user | Tells the customer "booked". |
| Effect on the business | Disputes with agencies. |
| Do this | Use "request" everywhere: "Request this fare", "My requests". Keep "booking" for issued tickets. |

<a id="agt-03"></a>

#### AGT-03. Expired fares still look valid

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | /agent. Source: [AgentHome.jsx:157](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx#L157) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-results.jpg) |
| Today | "Prices hold until 9:26 pm" stays in 12 px type after that time, and "Book this flight" stays active. |
| Problem | The agent learns it after typing all passenger names. |
| Why it matters | The server protects the price, but the page does not say so in time. |
| Effect on the user | Wasted typing. |
| Effect on the business | Agents lose confidence in the prices. |
| Do this | Show the minutes left beside the heading. At zero, disable the buttons and offer "Search again". |

<a id="agt-04"></a>

#### AGT-04. Nobody tells the agent that something changed

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Business decision |
| Where | /agent, /agent/enquiries. Source: [AgentHome.jsx:65](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx#L65) |
| Evidence | Read in the code, not tested. [Screenshot](screenshots/agent-home.jpg) |
| Today | No email is sent (spec 9.6). An open page does not refresh by itself, unlike the admin pages. |
| Problem | A confirmed fare can wait unseen. |
| Why it matters | Fares move. Time is money for both sides. |
| Effect on the user | Reloads the page to check. |
| Effect on the business | Confirmed fares expire before payment. |
| Do this | Refresh the lists every minute. Decide about emails (spec 18.2, question 10). |

<a id="agt-05"></a>

#### AGT-05. Expired and cancelled requests lead nowhere

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /agent/enquiries. Source: [BookingCard.jsx:12](../frontend/bhumi-holiday/src/pages/agent/BookingCard.jsx#L12) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-requests.jpg) |
| Today | These cards show the old price and no action. |
| Problem | The natural next step is to search the same trip again. |
| Why it matters | Every status should answer "what now?" |
| Effect on the user | Types the route again. |
| Effect on the business | Lost repeat requests. |
| Do this | Add "Search this trip again" with route, date and travellers. |

<a id="agt-06"></a>

#### AGT-06. Payment sends agents out of their workspace

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /agent/enquiries. Source: [BookingCard.jsx:98](../frontend/bhumi-holiday/src/pages/agent/BookingCard.jsx#L98) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-requests.jpg) |
| Today | "One of our bank accounts" opens the public contact page in the same tab. |
| Problem | The amount, number and account are on different pages. |
| Why it matters | It is the step that earns money. |
| Effect on the user | Goes back and forth. |
| Effect on the business | Wrong amounts, missing references. |
| Do this | Show the accounts inside the card, with copy buttons for account, amount and AGT number. |

<a id="agt-07"></a>

#### AGT-07. The hotel and package rate form is hidden at the end

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /agent. Source: [AgentHome.jsx:223](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx#L223) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-home.jpg) |
| Today | A small text link below five long cards, about 2,400 px down on a phone. |
| Problem | Hotels and packages are two of your services for agents. |
| Why it matters | What cannot be seen is not used. |
| Effect on the user | Does not know it exists. |
| Effect on the business | Fewer rate requests. |
| Do this | Add a tab or a button next to the search: "Ask for a rate". |

<a id="agt-08"></a>

#### AGT-08. The rate form does not jump to the first mistake

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /agent. Source: [RateRequestForm.jsx:26](../frontend/bhumi-holiday/src/pages/agent/RateRequestForm.jsx#L26) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-rate-form.jpg) |
| Today | After a wrong submit the focus stays on "Send request". |
| Problem | All other forms move it. Spec 16.1 requires it. |
| Why it matters | Keyboard and screen reader users get no signal. |
| Effect on the user | Presses again. |
| Effect on the business | None measurable. |
| Do this | Move the focus as in the other forms. |

<a id="agt-09"></a>

#### AGT-09. Agent results can only be sorted by price

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /agent. Source: [AgentHome.jsx:161](../frontend/bhumi-holiday/src/pages/agent/AgentHome.jsx#L161) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-results.jpg) |
| Today | Airline text and stops. No departure or duration sort, which travellers have. |
| Problem | Professional users get fewer tools than the public. |
| Why it matters | Agents search for a customer's exact wish. |
| Effect on the user | Reads long lists. |
| Effect on the business | Slower work. |
| Do this | Add the same sort menu and the filters of SRCH-09. |

<a id="agt-10"></a>

#### AGT-10. Dialogs leave a bright strip at the top

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /agent. Source: [ReviewBooking.jsx:31](../frontend/bhumi-holiday/src/pages/agent/ReviewBooking.jsx#L31) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-dialog-strip.jpg) |
| Today | The dark layer starts 24 px down, so part of the header stays bright. |
| Problem | The parent's `space-y-6` adds a top margin to the fixed layer. |
| Why it matters | A visible fault in the main workflow. |
| Effect on the user | Looks broken. |
| Effect on the business | None measurable. |
| Do this | Add `!m-0` to the two dialog layers, or render them outside the list. |

<a id="agt-11"></a>

#### AGT-11. Prices float in the middle of phone cards

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Visual design |
| Where | /agent, 390 px. Source: [BookingCard.jsx:60](../frontend/bhumi-holiday/src/pages/agent/BookingCard.jsx#L60) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-home-phone.jpg) |
| Today | The price is right-aligned inside a narrow block on the left. |
| Problem | It lines up with nothing. |
| Why it matters | The price is the key figure. |
| Effect on the user | Harder to scan. |
| Effect on the business | None measurable. |
| Do this | Align left on phones, or keep the price at the right edge. |

<a id="agt-12"></a>

#### AGT-12. A waiting applicant learns almost nothing

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | /agent, pending. Source: [AgentArea.jsx:21](../frontend/bhumi-holiday/src/pages/agent/AgentArea.jsx#L21) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/agent-pending.jpg) |
| Today | "We are checking your application", without a date or an expected time. |
| Problem | The data holds the application date. |
| Why it matters | Silence makes agencies look elsewhere. |
| Effect on the user | Applies again, or calls. |
| Effect on the business | Lost partners. |
| Do this | Show "Sent on 30 December" and how long a decision usually takes, if you can promise it. |


---

## 10. Admin experience

![Leads today](screenshots/leads-desktop.jpg)

**Keep:** waiting time in office hours, the promised time on each lead, "Same number as", notes that save themselves, drafts that survive a refresh, questions that explain the consequence, and the profit warning.

| Task | Clicks today | Could be |
|---|---|---|
| Find the most urgent lead | Scroll through up to 11 screens | 0, it is on top |
| Answer and mark as contacted | 3 | 1 or 2 |
| Confirm an unchanged fare | 2 | 2 |
| Issue with PNR | 2 and typing | Same |
| Make a ticket from a lead | New search, then all data again | 2 and the PNR |

<a id="tkt-01"></a>

#### TKT-01. The ticket form starts with the admin as passenger and recipient

| | |
|---|---|
| Severity, effort | **Critical**, Small |
| Type | Functional defect |
| Where | /search, Get ticket. Source: [TicketModal.jsx:48](../frontend/bhumi-holiday/src/components/TicketModal.jsx#L48) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/ticket-form.jpg) |
| Today | Adult 1 is filled with the admin's name, and Email with the admin's address. |
| Problem | Both look like finished fields. Nothing says they belong to the person issuing the ticket. |
| Why it matters | Airlines refuse boarding when the name differs from the ID. The email also decides whose My trips shows the ticket. |
| Effect on the user | The wrong name on an e-ticket, and no ticket in the customer's account. |
| Effect on the business | Reissue costs, and a customer stranded at the airport. |
| Do this | Start both fields empty and require them. When the form is opened from a lead, fill them from that lead. |

<a id="adm-01"></a>

#### ADM-01. Two leads fill a whole screen

| | |
|---|---|
| Severity, effort | **High**, Large |
| Type | Usability |
| Where | /admin/leads. Source: [AdminLeads.jsx:90](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L90) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-desktop.jpg) |
| Today | Each card is 367 to 535 px high. One page of 25 leads is 10,167 px long, on a 1,152 px column even at 1920 px. |
| Problem | All details and an empty notes field are open on every card. |
| Why it matters | Nobody can see what is waiting. |
| Effect on the user | Scrolls through 11 screens. |
| Effect on the business | Slow replies, which is your main promise. |
| Do this | Use a table with one row per lead and a side panel for the open one. Eight rows fit in the space of two cards. |

<a id="adm-02"></a>

#### ADM-02. A new lead pushes the list down under the mouse

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Usability |
| Where | /admin/leads. Source: [AdminLeads.jsx:26](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L26) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-desktop.jpg) |
| Today | At the top of the page, the minute refresh moved the first card by 379 px. |
| Problem | A click meant for one customer can land on another. Further down the page the position is kept. |
| Why it matters | The change is silent. |
| Effect on the user | WhatsApp or status on the wrong lead. |
| Effect on the business | Mistakes with customer data. |
| Do this | Show "1 new lead" at the top and insert it only on a click. |

<a id="adm-03"></a>

#### ADM-03. The longest waiting lead is at the bottom

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Usability |
| Where | /admin/leads. Source: [AdminLeads.jsx:319](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L319) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-desktop.jpg) |
| Today | Always newest first. Late leads turn red, but stay where they are. |
| Problem | The list works against the 30-minute promise. |
| Why it matters | The oldest open lead is the most urgent. |
| Effect on the user | Has to search for red borders. |
| Effect on the business | Broken promises. |
| Do this | Open with "New, longest wait first". Show the minutes left until the promised time. |

<a id="adm-09"></a>

#### ADM-09. "Mark issued" is the strongest button before the fare is confirmed

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Business decision |
| Where | /admin/agent-bookings. Source: [AdminAgentBookings.jsx:154](../frontend/bhumi-holiday/src/pages/admin/AdminAgentBookings.jsx#L154) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/admin-bookings.jpg) |
| Today | On a request that is "Waiting for us", Confirm fare is outlined and Mark issued is filled. |
| Problem | The design pushes the last step first. It is allowed today (spec 18.2, question 7). |
| Why it matters | Issuing cannot be undone. |
| Effect on the user | Presses the wrong one. |
| Effect on the business | Unconfirmed prices on final bookings. |
| Do this | Make the next logical step the filled button. Offer "Issue without confirming" as a text link, if you keep the rule. |

<a id="adm-10"></a>

#### ADM-10. Tickets are typed from scratch

| | |
|---|---|
| Severity, effort | **High**, Large |
| Type | Optional enhancement |
| Where | /search, as admin. Source: [FlightSearch.jsx:244](../frontend/bhumi-holiday/src/pages/FlightSearch.jsx#L244) |
| Evidence | Read in the code, not tested. [Screenshot](screenshots/ticket-form.jpg) |
| Today | A lead holds name, phone, email, flight and fare. To make the ticket, the admin searches the flight again and types the data again. |
| Problem | There is no link between lead and ticket. |
| Why it matters | Copying by hand causes the errors of TKT-01. |
| Effect on the user | Repeats work for each sale. |
| Effect on the business | Minutes per ticket, and mistakes. |
| Do this | Add "Create ticket" to a lead. Fill the form from it, and set the lead to Booked afterwards. |

<a id="adm-11"></a>

#### ADM-11. A normal coupon cannot be created

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | /admin/coupons. Source: [AdminCoupons.jsx:46](../frontend/bhumi-holiday/src/pages/admin/AdminCoupons.jsx#L46) |
| Evidence | Read in the code, not tested. [Screenshot](screenshots/traveller-coupons.jpg) |
| Today | "10% off fares from ₹3,000, at most ₹500" is refused: the lowest fare may not be above the largest saving. |
| Problem | The server compares two figures that have nothing to do with each other (`CoupenController`, lines 69 and 94). |
| Why it matters | The spec does not mention this limit. |
| Effect on the user | Cannot do the obvious. |
| Effect on the business | Coupons with a minimum of ₹100 instead of ₹3,000. |
| Do this | Remove the comparison on the server, then the message here. |

<a id="tkt-02"></a>

#### TKT-02. The ticket prints made-up numbers and names

| | |
|---|---|
| Severity, effort | **High**, Small |
| Type | Functional defect |
| Where | E-ticket PDF. Source: [ticket-template.html:228](../src/main/resources/templates/ticket-template.html#L228) |
| Evidence | Rendered and tested locally with made-up data. [Sample ticket](screenshots/ticket-sample.pdf) |
| Today | "Ticket No" is the PNR with 1, 2, 3 added. An empty name prints as "Passenger 2". "Booking Time" is when the PDF was made. |
| Problem | An airline ticket number has 13 digits. This column shows something else under that name. |
| Why it matters | A ticket is a legal and personal document. |
| Effect on the user | Gives a false number to the airline. |
| Effect on the business | Loss of credibility at the worst moment. |
| Do this | Remove the column unless real numbers are entered. Require every name. Rename to "Ticket made on". |

<a id="tkt-03"></a>

#### TKT-03. Every ticket says it cannot be refunded

| | |
|---|---|
| Severity, effort | **High**, Medium |
| Type | Business decision |
| Where | E-ticket PDF. Source: [ticket-template.html:260](../src/main/resources/templates/ticket-template.html#L260) |
| Evidence | Rendered and tested locally with made-up data. [Sample ticket](screenshots/ticket-sample.pdf) |
| Today | "Non-refundable and non-changeable", 15 kg and 7 kg baggage, and "3 hours before" are printed on all tickets. |
| Problem | Your terms say the rules depend on the fare. Baggage also differs. |
| Why it matters | Spec 18.2, questions 4, 5 and 6. |
| Effect on the user | Gives up a refund they could get, or pays for extra baggage. |
| Effect on the business | Complaints, and a contradiction in writing. |
| Do this | Let the admin choose refund rule and baggage per ticket. Print nothing when it is unknown. |

<a id="adm-04"></a>

#### ADM-04. Writing on WhatsApp does not count as contact

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /admin/leads. Source: [AdminLeads.jsx:38](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L38) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-desktop.jpg) |
| Today | The button opens WhatsApp. The status stays New and the clock goes on until someone changes it. Going straight from New to Quoted saves no contact time. |
| Problem | Two steps for one act. |
| Why it matters | Your reply times cannot be measured. |
| Effect on the user | Forgets the second step. |
| Effect on the business | False alarms and false numbers. |
| Do this | After the click ask: "Mark as contacted?" Save the contact time for every first change away from New. |

<a id="adm-05"></a>

#### ADM-05. One arrow key changes a status

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /admin/leads. Source: [AdminLeads.jsx:169](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L169) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/lead-status-changed.jpg) |
| Today | With the menu focused, each press of the down arrow saved a new status: Contacted, then Quoted. |
| Problem | On Windows, a closed menu changes at once. |
| Why it matters | There is no undo. The contact time is saved for good. |
| Effect on the user | Changes it by accident. |
| Effect on the business | Wrong records. |
| Do this | Add "Undo" to the message, or use a menu that saves only on Enter. |

<a id="adm-06"></a>

#### ADM-06. The tabs show no numbers

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /admin. Source: [AdminArea.jsx:15](../frontend/bhumi-holiday/src/pages/admin/AdminArea.jsx#L15) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-desktop.jpg) |
| Today | Leads, Agents and Agent bookings look the same with none or twenty waiting. |
| Problem | The admin has to open each tab to find work. |
| Why it matters | One person handles several queues. |
| Effect on the user | Misses an agent request. |
| Effect on the business | Requests expire unanswered. |
| Do this | Show a count beside each: new leads, pending agents, waiting requests. |

<a id="adm-07"></a>

#### ADM-07. On a phone the menu takes four rows and scrolls away

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /admin, below 1024 px. Source: [AdminArea.jsx:74](../frontend/bhumi-holiday/src/pages/admin/AdminArea.jsx#L74) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-phone.jpg) |
| Today | Six tabs wrap into three rows, plus one for Website and Sign out. |
| Problem | The first lead starts at half the screen, and the menu is gone after scrolling. |
| Why it matters | Owners answer leads from a phone. |
| Effect on the user | Scrolls to the top to switch. |
| Effect on the business | Slower replies. |
| Do this | One row that scrolls sideways, as in the agent area. Keep it in view. |

<a id="adm-08"></a>

#### ADM-08. Search works only by number or name

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Usability |
| Where | /admin/leads, /admin/agent-bookings, /admin/agents. Source: [AdminAgentBookings.jsx:233](../frontend/bhumi-holiday/src/pages/admin/AdminAgentBookings.jsx#L233) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/admin-bookings.jpg) |
| Today | Agent bookings: AGT number only. Leads: name, phone or ENQ number. Agents: no search. |
| Problem | Calls start with "the Goa trip" or an agency name. |
| Why it matters | The first seconds of a call matter. |
| Effect on the user | Asks the customer for a number. |
| Effect on the business | Looks unprepared. |
| Do this | Search by agency, passenger, city and PNR. |

<a id="adm-12"></a>

#### ADM-12. Settings have two Save buttons and no warning

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /admin/settings. Source: [AdminSettings.jsx:119](../frontend/bhumi-holiday/src/pages/admin/AdminSettings.jsx#L119) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/settings.jpg) |
| Today | Website and agent settings are saved apart. Leaving the page drops changes without a question. |
| Problem | The first button looks like it saves everything. |
| Why it matters | These values change promises and prices at once. |
| Effect on the user | Believes it was saved. |
| Effect on the business | Wrong reply promise or discount limit. |
| Do this | Save each section on its own, show "Not saved yet", and warn before leaving. |

<a id="adm-13"></a>

#### ADM-13. No holidays are set on the live site

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Business decision |
| Where | Live settings. Source: [AdminSettings.jsx:71](../frontend/bhumi-holiday/src/pages/admin/AdminSettings.jsx#L71) |
| Evidence | Seen on the live site or the public web |
| Today | The live list was empty on 1 January 2027. |
| Problem | If the office closes on 14 January (Uttarayan) or 26 January, the site will promise a reply within 30 minutes on that day. |
| Why it matters | The promise is automatic. |
| Effect on the user | Waits for an answer. |
| Effect on the business | A broken promise to every visitor of the day. |
| Do this | Add the closing days now. It needs no code. |

<a id="tkt-04"></a>

#### TKT-04. Two switches do not work with the keyboard, and one does nothing

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /search, Get ticket. Source: [TicketModal.jsx:10](../frontend/bhumi-holiday/src/components/TicketModal.jsx#L10) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/ticket-form.jpg) |
| Today | The switches are plain boxes. Tab skips them, and a click on the text does nothing. "Include company details" has no effect (spec 18.1, limit 4). |
| Problem | They have no role, name or state. |
| Why it matters | WCAG 2.2, criteria 2.1.1 and 4.1.2. |
| Effect on the user | Cannot use them without a mouse. |
| Effect on the business | Prices on a ticket that should not show them. |
| Do this | Use real check boxes. Remove "Include company details". |

<a id="tkt-05"></a>

#### TKT-05. The ticket does not look like your business

| | |
|---|---|
| Severity, effort | **Medium**, Medium |
| Type | Visual design |
| Where | E-ticket PDF. Source: [ticket-template.html:39](../src/main/resources/templates/ticket-template.html#L39) |
| Evidence | Rendered and tested locally with made-up data. [Sample ticket](screenshots/ticket-sample.pdf) |
| Today | Blue headings, an orange CONFIRMED badge and a bar in orange, green, blue and black, beside a brown logo. "No show refund is not applicable" is a double negative. |
| Problem | Orange usually warns. PNR appears three times under two names. |
| Why it matters | It is the one thing every customer keeps. |
| Effect on the user | Looks home-made. |
| Effect on the business | Weak last impression. |
| Do this | Use two colours from the logo. Order: PNR, flight, passengers, baggage, help number. Write "No refund if you miss the flight." |

<a id="tkt-06"></a>

#### TKT-06. The dialog is called "Download ticket" but creates one

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Usability |
| Where | /search, as admin. Source: [TicketModal.jsx:169](../frontend/bhumi-holiday/src/components/TicketModal.jsx#L169) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/ticket-form.jpg) |
| Today | "Get ticket" opens "Download ticket". Both buttons save a new ticket to a customer's account. |
| Problem | Nothing says that a record is created. |
| Why it matters | Downloading and then emailing saves it twice. |
| Effect on the user | Presses both. |
| Effect on the business | Duplicate tickets. |
| Do this | Call it "Create e-ticket". Offer "Create and email" and "Create and download". |

<a id="adm-14"></a>

#### ADM-14. Cancelling has no way back on agent bookings

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Usability |
| Where | /admin/agent-bookings. Source: [AdminAgentBookings.jsx:183](../frontend/bhumi-holiday/src/pages/admin/AdminAgentBookings.jsx#L183) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/admin-cancel.jpg) |
| Today | "Yes, cancel it" stands alone. Leads and coupons offer "Keep it" beside it. |
| Problem | The same question is asked in two ways. |
| Why it matters | Consistency prevents mistakes. |
| Effect on the user | Looks for the way out. |
| Effect on the business | None measurable. |
| Do this | Add "Keep it". |


---

## 11. Mobile responsiveness

| Check | Result |
|---|---|
| Sideways scrolling | None at 9 widths on 42 pages, and none in Firefox or WebKit |
| Text cut off | Airport names only ([SRCH-08](#srch-08), [SRCH-07](#srch-07)) |
| Touch targets, public pages | All buttons and fields are 42 px or higher |
| Touch targets, work areas | 11 kinds of links under 24 px ([A11Y-01](#a11y-01)) |
| Overlaps | The WhatsApp button ([WA-01](#wa-01), [WA-02](#wa-02)) |
| Keyboard and zoom on iPhone | Fields use 16 px on touch screens, so the page should not zoom. Not tested on a real phone |
| Sticky bars | 117 px on a phone with results. At 200% zoom they take 29% of the height |
| Calendar | Opens upwards when there is no room below. Fits at 390 px |
| Dialogs | Fit, and scroll inside. Back leaves the page ([SRCH-04](#srch-04)) |
| Tables | Route tables wrap well. Leads and requests are cards |
| Footer | 1,391 px high ([NAV-03](#nav-03)) |
| Speed | See below |

**Speed of the live site.** Three runs per page from one computer, with a slowed processor and a 1.6 Mbit/s connection. The largest text appeared after 0.8 to 1.1 seconds on `/`, `/search` and `/contact`, with almost no layout movement. Each page loaded about 305 KB. These are laboratory values, not those of your visitors. All the public pages share one script of 593 KB before compression, and it could be split.

**Tablet.** At 768 px the results look like wide phone cards with much empty space. At 1024 px the sticky bar cuts the airports to "Ahmedabad, I...".

---

## 12. Accessibility

Automated checks with axe (WCAG 2.2 A and AA) ran on 38 page states, at two widths and in both themes: 152 runs.

| Finding | Where |
|---|---|
| Contrast 4.3:1 | Green button in the coupon notice ([A11Y-02](#a11y-02)) |
| Spoken name differs from the visible one | Account menu and two lists ([A11Y-03](#a11y-03)) |
| Nothing else | |

Checks by hand:

| Check | Result |
|---|---|
| Tab order, home and results | Logical, visible focus, skip link works |
| Dialogs | Keep the focus, close with Escape, return the focus |
| Airport search and calendar | Work fully with the keyboard |
| First mistake gets the focus | Yes in five forms. No in the agent rate form ([AGT-08](#agt-08)) |
| Ticket switches | Cannot be reached ([TKT-04](#tkt-04)) |
| Reduced motion | Respected by stylesheet and animations |
| 400% zoom (320 px) | Home page reflows |
| Dark mode | Complete, and no contrast failures |
| Screen reader | **Not tested** |
| Names in Gujarati or Hindi | Accepted, but the font Inter has neither script, so the letters change style |

<a id="a11y-01"></a>

#### A11Y-01. Small touch targets in the work areas

| | |
|---|---|
| Severity, effort | **Medium**, Small |
| Type | Functional defect |
| Where | /dashboard, /agent, /admin. Source: [AdminLeads.jsx:50](../frontend/bhumi-holiday/src/pages/admin/AdminLeads.jsx#L50) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/leads-phone.jpg) |
| Today | 11 kinds of links are under 24 px high: phone, email, Billing details, Download ticket, All enquiries. Public pages pass. |
| Problem | WCAG 2.2, criterion 2.5.8, asks for 24 px or enough space around. |
| Why it matters | Admins answer on phones. |
| Effect on the user | Hits the wrong line. |
| Effect on the business | Wrong calls. |
| Do this | Give these links 44 px on touch screens, as the public pages have. |

<a id="a11y-02"></a>

#### A11Y-02. Two contrast values are just below the limit

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Functional defect |
| Where | Coupon notice, blue buttons. Source: [CouponNotice.jsx:16](../frontend/bhumi-holiday/src/components/CouponNotice.jsx#L16) |
| Evidence | Rendered and tested locally with made-up data. [Screenshot](screenshots/coupon-in-three-places.jpg) |
| Today | White on the green coupon button is 4.3:1. White at the light end of the blue button gradient is 4.4:1. |
| Problem | 4.5:1 is required. |
| Why it matters | The gradient is the cause, and has no use. |
| Effect on the user | Slightly harder to read. |
| Effect on the business | None. |
| Do this | Use #0F7A41 and a flat blue. |

<a id="a11y-03"></a>

#### A11Y-03. Spoken names differ from visible ones

| | |
|---|---|
| Severity, effort | **Low**, Small |
| Type | Functional defect |
| Where | Header menu, agent and coupon lists. Source: [Navbar.jsx:139](../frontend/bhumi-holiday/src/components/Navbar.jsx#L139) |
| Evidence | Rendered and tested locally with made-up data |
| Today | The account button shows "Meera", but is called "Account menu of Meera". "Cancel request" is called "Cancel AGT-10001". |
| Problem | Voice control looks for the visible words. WCAG criterion 2.5.3. |
| Why it matters | Six controls are affected. |
| Effect on the user | "Click cancel request" does nothing. |
| Effect on the business | None measurable. |
| Do this | Start the spoken name with the visible text: "Cancel request AGT-10001". |


---

## 13. Hallmark design violations

Hallmark is stricter than most design guides. Its linter reported 99 failures, 11 warnings about habits and 87 notes in 67 files. I checked the groups by hand. At least ten failures are false alarms, such as icons read as italic text and a loading icon read as a "notch".

| Gate | What it found | Does it hurt here? |
|---|---|---|
| 2a | Blue gradient in hero, page headers, banners and coupon | Yes. It is the main reason for the template look ([BRD-02](#brd-02)) |
| 3, 8, 9 | Icon in a rounded box above a heading, four times in a row. Same section shape | Yes ([HOM-04](#hom-04)) |
| 29 | Blurred lights, glass effects, glowing shadows | Yes, mildly |
| 1, F19 | Inter as the heading font, five weights | Yes. Nothing about the type is yours |
| 67 | Capital letters with wide spacing as labels, 19 places | A little. Harder to read at 12 px ([BRD-05](#brd-05)) |
| 58 | Up to 214 words on one screen | No on the payment page, where words are the point. Yes on the home page |
| 78 | Section headings of 30 px under a 48 px headline | A little |
| 30a | Emoji in headings: waving hand, party popper, heart | Yes on a payment-related site |
| 10a | `transition: all`, 26 places | No visible harm. Clean up over time |
| 48 | Colours written into classes, 25 places | Slows every redesign |
| 42 | Standard menu and five-column footer | Only the footer ([NAV-03](#nav-03)) |
| 20 | No Hallmark stamp | Irrelevant for an existing site |

**Patterns from your list that are not a problem here:** stock photos (there are none), oversized hero, and too much white space. I do not flag those.

**Smallest change that settles them:** a restyle of colour, type and components fixes gates 1, 2a, 29, 30a, 48 and 67. Only a new composition fixes 3, 8 and 9.

---

## 14. Content and microcopy

The English is plain and friendly, and grammar mistakes are rare. The problems are mixed terms and words in the wrong place.

| Where | Today | Better |
|---|---|---|
| Home, hero | Reply within 30 minutes / During office hours | Open now. We reply within 30 minutes |
| Home, services | Send your trip → | Ask about hotels |
| Search, header | Live fares · No account needed | Live fares within India. No account needed. |
| Search, results | Airline fares are dynamic. Prices are valid as of search time and may change at issuance. | We confirm the fare before you pay. It can change until then. |
| Search, results | Separate PNRs per person at quoted fare | Each person gets a separate booking code (PNR) at these fares |
| Search, button | Enquire | Ask for this fare |
| Search, no match | Try adjusting your filter criteria. | Remove a filter to see more flights. |
| Search, failed | The search did not work | We could not reach the airlines. Try again, or ask us to find this flight. |
| Login | OTP, one-time password, code | Code |
| Login, no account | No account with this email. Please create one. | Your email is confirmed. There is no account yet. What is your name? |
| Signup, step 4 | Required for invoicing & GST compliance | Only if you need a GST invoice |
| My trips | Download | Open ticket (PDF) |
| My trips | After that | Later trips |
| My trips | Ready to fly? | Search flights |
| Agent | Book this flight | Request this fare |
| Agent, coupon | Applied by itself | Applied automatically |
| Admin, settings | Flights, most % off | Largest discount on flights, % |
| Admin, settings | Least profit, ₹ | Smallest profit per booking, ₹ |
| Admin, settings | Fare holds, minutes | Agent prices stay valid for, minutes |
| Contact, FAQ | Yes! We specialise in group bookings. | Yes. Tell us the route and dates, and you get one quote. |
| Ticket | No show refund is not applicable | No refund if you miss the flight |
| Ticket | Kindly double-check the terminal information | Check the terminal before you leave |

**Use one word for one thing**

| Use | For | Not |
|---|---|---|
| Enquiry | Customer request with an ENQ number | Inquiry, request |
| Request | Agent request with an AGT number | Enquiry, booking |
| Booking | Only after the ticket is issued | |
| Code | Sign-in code | OTP, one-time password |
| Booking code (PNR) | First mention on a page, then PNR | |

---

## 15. Missing trust indicators

| Indicator | Today | Who can supply it |
|---|---|---|
| Google listing marked open | Permanently closed | You |
| Reviews | 5.0 from 4 on Google. None on the site | You, with permission |
| Owner's name and photo | Empty field in the code | You |
| Founding year | Empty | You |
| GST number | Empty | You |
| Registrations, such as IATA | Empty. Add only if you hold one | You |
| Photo of the office | None | You |
| A checked example quote | None | You and a designer |
| Open or closed now | Not shown | Code exists |
| Official accounts | Present and good | Move the warning up ([PAY-01](#pay-01)) |
| How to check a ticket | Present and very good | Show it in My trips too |
| Help after booking | One sentence on About | Write what you do when a flight moves |

Never fill these with invented values. An empty place is better than a false one.

---

## 16. Differences from the functional specification

| Spec | What the code does | Related |
|---|---|---|
| 7.4: the WhatsApp button hides when it would cover a field or button of a form | True inside forms only. It covers buttons elsewhere | [WA-01](#wa-01) |
| 7.4: three topics | The third opens an empty chat | [WA-03](#wa-03) |
| 8.1: shows a ticket once, even if it was created twice | Not for older tickets without a travel date. They are listed before the check for duplicates ([tripUtils.js](../frontend/bhumi-holiday/src/utils/tripUtils.js)) | |
| 8.1: upcoming and past trips | "Past" starts at the planned departure | [TRV-02](#trv-02) |
| 8.3: `/coupon-success` shows a personal coupon | Shows "N/A" when there is none | [CPN-01](#cpn-01) |
| 6: every form saves a lead before WhatsApp | The copy button in the flight enquiry does not | [ENQ-04](#enq-04) |
| 10.7: price and discount are filled in | So are the admin's name and email, which the spec does not say | [TKT-01](#tkt-01) |
| 10.5: coupon rules | The limit between lowest fare and largest saving is not described | [ADM-11](#adm-11) |
| 16.1: works with the keyboard | Not the ticket switches | [TKT-04](#tkt-04) |
| 16.1: focus moves to the first mistake | Not in the agent rate form | [AGT-08](#agt-08) |
| Title: describes commit `11dfad1` | The branch is at `92e427c` | |
| Privacy policy: Cloudflare, OpenAI | Icons are part of the site. The default model is your own | [LEG-01](#leg-01) |

**Differences from your brief**

- "Remaining seat information" no longer exists. It was removed because the number was false.
- "Fare validity countdown" for agents is a fixed time, not a countdown ([AGT-03](#agt-03)).
- The group page no longer names a minimum size. The form still accepts 2 ([GRP-01](#grp-01)).

The website's own [README](../frontend/bhumi-holiday/README.md) is out of date. It still describes coupons at signup and a three-step signup.

---

## 17. Known business limitations

### By type

**Existing functional defects**

- [TKT-01](#tkt-01) The ticket form starts with the admin as passenger and recipient (critical, small)
- [WA-01](#wa-01) The WhatsApp button covers the copy button of the account number (high, small)
- [WA-02](#wa-02) It also covers ticket downloads and the main coupon button (high, small)
- [SRCH-02](#srch-02) With a coupon, the two prices on a card do not add up (high, medium)
- [AUTH-02](#auth-02) "This account already exists" comes after all the work (high, medium)
- [TRV-02](#trv-02) A delayed flight disappears from the top (high, small)
- [ADM-11](#adm-11) A normal coupon cannot be created (high, small)
- [TKT-02](#tkt-02) The ticket prints made-up numbers and names (high, small)
- [TOOL-01](#tool-01) A password is written into a page in the repository (high, small)
- [ENQ-04](#enq-04) "Copy the message instead" saves no lead (medium, small)
- [AUTH-05](#auth-05) Signup accepts a phone number that cannot exist (medium, small)
- [CPN-01](#cpn-01) Customers without a coupon are congratulated on "N/A" (medium, small)
- [AGT-08](#agt-08) The rate form does not jump to the first mistake (medium, small)
- [TKT-04](#tkt-04) Two switches do not work with the keyboard, and one does nothing (medium, small)
- [A11Y-01](#a11y-01) Small touch targets in the work areas (medium, small)
- [SRCH-10](#srch-10) "3+ stops" hides flights with more than 3 (low, small)
- [ENQ-08](#enq-08) Three fields point to help text that does not exist (low, small)
- [WA-03](#wa-03) "General enquiry" opens an empty chat (low, small)
- [A11Y-02](#a11y-02) Two contrast values are just below the limit (low, small)
- [A11Y-03](#a11y-03) Spoken names differ from visible ones (low, small)

**Business decisions that need an answer**

- [TRU-01](#tru-01) Google says the business is permanently closed (critical, small)
- [TRU-02](#tru-02) No person, photo, GST number, founding year or review anywhere (high, small)
- [SRCH-17](#srch-17) International trips leave without a trace (high, medium)
- [ENQ-01](#enq-01) The quote itself cannot be sent with the enquiry (high, large)
- [AUTH-01](#auth-01) Travellers must give PAN and address to see a ticket (high, medium)
- [AGT-04](#agt-04) Nobody tells the agent that something changed (high, small)
- [ADM-09](#adm-09) "Mark issued" is the strongest button before the fare is confirmed (high, small)
- [TKT-03](#tkt-03) Every ticket says it cannot be refunded (high, medium)
- [ENQ-05](#enq-05) Four forms, two ways to ask for permission (medium, small)
- [HOM-07](#hom-07) With train messages on, the only experience claim is about trains (medium, small)
- [GRP-01](#grp-01) The smallest group is 2, but the page speaks of weddings and parties (medium, small)
- [RTE-04](#rte-04) "Ask about this route" skips lead saving (medium, small)
- [LEG-01](#leg-01) The privacy policy names two services that the site no longer matches (medium, small)
- [AUTH-06](#auth-06) Signup asks for the name twice (medium, small)
- [ADM-13](#adm-13) No holidays are set on the live site (medium, small)

**Optional enhancements**

- [QTE-01](#qte-01) The page never shows what a checked quote looks like (high, medium)
- [ADM-10](#adm-10) Tickets are typed from scratch (high, large)
- [CON-03](#con-03) No map, directions or photo of the office (medium, small)
- [SRCH-12](#srch-12) The tax split arrives from the server but is never shown (low, small)

Visual and usability issues are in the [full list](#23-full-issue-list).

### Limits from the specification and how they feel

| Limit | What people notice | Type |
|---|---|---|
| Maximum saving per booking and per person | Prices that do not add up ([SRCH-02](#srch-02)) | Defect and decision |
| A fare exactly on the edge of a range gets no discount | A coupon that fails for one rupee. Checked in the spec, not reproduced | Defect |
| "3+ stops" finds only 3 | Missing flights ([SRCH-10](#srch-10)) | Defect |
| Smallest group is 2 | Wrong form for couples ([GRP-01](#grp-01)) | Decision |
| 9 adults and 9 children | A search for 18 that an airline may not book at once. The form allows it, and only suggests a group quote | Decision. Suggest the group form from 10 |
| Every ticket "non-refundable" | Contradicts the terms ([TKT-03](#tkt-03)) | Decision |
| Fixed baggage | May be wrong for the fare ([TKT-03](#tkt-03)) | Decision |
| Issuing without confirming | The design pushes it ([ADM-09](#adm-09)) | Decision |
| 24 clock hours for agents | A request on Saturday evening can expire before Monday's full day | Decision. Suggest office hours |
| `/coupon-success` without a link | Looks broken without a coupon ([CPN-01](#cpn-01)) | Decision |
| No enquiry status for customers | Silence after sending ([TRV-04](#trv-04)) | Enhancement. Explain it for now |
| Flight supplier without a contract | Search can stop without notice | Risk. The failed state must carry the business ([SRCH-03](#srch-03)) |

---

## 18. Prioritised recommendations

**Severity.** Critical: harms a customer or the business now. High: costs trust, enquiries or much time. Medium: clear friction. Low: polish.

**Effort.** Small: a text, or one file. Medium: one screen or several files. Large: a new screen, server work, or the whole design system.

### Ten improvements with the highest impact

| # | Improvement | Issues |
|---|---|---|
| 1 | Reopen the Google listing and show who you are | [TRU-01](#tru-01), [TRU-02](#tru-02) |
| 2 | Make the e-ticket safe: names, recipient, numbers, conditions | [TKT-01](#tkt-01), [TKT-02](#tkt-02), [TKT-03](#tkt-03) |
| 3 | Protect the payment moment on phones | [WA-01](#wa-01), [PAY-01](#pay-01), [PAY-03](#pay-03) |
| 4 | One entry on the home page with three clear choices | [HOM-01](#hom-01), [HOM-02](#hom-02) |
| 5 | Show an example of a checked quote, and accept the file | [QTE-01](#qte-01), [ENQ-01](#enq-01) |
| 6 | Put conditions next to the fare, and make coupon prices add up | [SRCH-01](#srch-01), [SRCH-02](#srch-02) |
| 7 | Never end in a dead end: failed search, Back, trips abroad | [SRCH-03](#srch-03), [SRCH-04](#srch-04), [SRCH-17](#srch-17) |
| 8 | Leads as a list, with the longest wait first | [ADM-01](#adm-01), [ADM-02](#adm-02), [ADM-03](#adm-03) |
| 9 | Agent requests that can be searched and show the next step | [AGT-01](#agt-01), [AGT-02](#agt-02), [AGT-03](#agt-03) |
| 10 | A look that comes from your logo, with larger text | [BRD-01](#brd-01), [BRD-03](#brd-03) |

### Quick wins

High value, small effort, and no business rule changes:

- [TKT-01](#tkt-01) The ticket form starts with the admin as passenger and recipient (critical, small)
- [WA-01](#wa-01) The WhatsApp button covers the copy button of the account number (high, small)
- [WA-02](#wa-02) It also covers ticket downloads and the main coupon button (high, small)
- [HOM-02](#hom-02) The headline speaks only to people who already hold a quote (high, small)
- [SRCH-01](#srch-01) The conditions of a fare stand below the last result (high, small)
- [PAY-01](#pay-01) The warning comes after the account numbers (high, small)
- [TRV-02](#trv-02) A delayed flight disappears from the top (high, small)
- [AGT-02](#agt-02) A request is called enquiry, request and booking (high, small)
- [AGT-03](#agt-03) Expired fares still look valid (high, small)
- [ADM-02](#adm-02) A new lead pushes the list down under the mouse (high, small)
- [ADM-11](#adm-11) A normal coupon cannot be created (high, small)
- [TKT-02](#tkt-02) The ticket prints made-up numbers and names (high, small)
- [TOOL-01](#tool-01) A password is written into a page in the repository (high, small)

### Needs significant redesign

- Home page composition and entry ([HOM-01](#hom-01), [HOM-04](#hom-04))
- Colour, type and components from the logo ([BRD-01](#brd-01), [BRD-03](#brd-03), [BRD-05](#brd-05))
- Leads ([ADM-01](#adm-01)) and agent requests ([AGT-01](#agt-01))
- My trips on phones ([TRV-01](#trv-01))
- Ticket from a lead ([ADM-10](#adm-10))

### Needs your approval first

| Change | Question for you |
|---|---|
| [AUTH-01](#auth-01) PAN at signup | May it become optional and be asked for only with an invoice? |
| [SRCH-17](#srch-17) Trips abroad | May the site save a lead before WhatsApp? |
| [ENQ-01](#enq-01) Quote upload | May files be stored, where, and for how long? |
| [ENQ-05](#enq-05) Permission | Tick box everywhere, or a sentence everywhere? |
| [SRCH-02](#srch-02) Coupon maximum | Per booking or per person? |
| [TKT-03](#tkt-03) Ticket conditions | Who enters refund rule and baggage? |
| [ADM-09](#adm-09) Issue without confirming | Keep it? |
| [AGT-04](#agt-04) Emails to agents | On which status changes? |
| [GRP-01](#grp-01) Smallest group | Which number? |
| [CPN-01](#cpn-01) Coupon page | Remove it? |
| [AUTH-06](#auth-06) Company field | May it be optional? |

### Already good. Do not lose it

- "If we can't, we'll tell you honestly." No portal says that.
- The reply promise that follows office hours, holidays and closing time.
- Saving the lead first, one number for a double click, and the fallback to WhatsApp.
- Errors in plain words, with the focus on the first one.
- "Check it with the airline" on the payment page.
- The three check-in states and the calendar reminder.
- No false urgency: the untrue seat count was removed on purpose.
- Route pages with real local advice.
- Price breakdown and price history for agents.
- Confirmation questions that say what will happen.
- Full keyboard use, dark mode, and no layout breaks.

---

## 19. Recommended design system

Values are for direction 1, which I recommend in section 21. The structure is the same for all three.

**Colour**

| Name | HEX | Use |
|---|---|---|
| Paper | `#FDFBFB` | Page |
| Paper 2 | `#F3ECEA` | One tinted section per page, selected rows |
| Ink | `#2B1A17` | Text and prices |
| Ink 2 | `#644C45` | Help text |
| Umber | `#3C2420` | Main button, dark section. From the logo |
| Clay | `#9C6448` | Focus ring, lines on dark. From the logo |
| Note | `#7D4A31` | Your comments on a quote |
| Marigold | `#F6C945` | Marked text, main button on dark. Never small text on white |
| Line | `#DCCFCA` | Dividers |
| Field | `#8A736C` | Field borders |
| Done | `#1F6B42` | Confirmed, issued |
| Wait | `#8A5A00` | Waiting |
| Error | `#A3241C` | Errors and late leads only |
| WhatsApp | `#0F7A41` | Only links that open WhatsApp |

**Type**

| Role | Font | Size |
|---|---|---|
| Headline | Rasa 500 | 44 to 92 px |
| Section heading | Rasa 500 | 32 to 52 px |
| Small heading | Rasa 500 | 24 px |
| Text | Mukta Vaani 400 | 17 px, line height 1.55 |
| Labels, tables | Mukta Vaani 400 and 600 | 15 to 16 px |
| Figures | Same font, equal widths | |

Both fonts are free and contain Gujarati letters, so a name typed in Gujarati keeps the same style.

**Space:** 4, 8, 12, 16, 20, 24, 32, 48, 64, 96 and 128 px. **Corners:** 3 px everywhere. **Shadows:** none. Use lines or a tint.

**Components**

| Component | Rule |
|---|---|
| Main button | One per view. Flat, 50 px high, no icon |
| Quiet button | Outline. For everything else |
| WhatsApp link | Green, with the logo, only if it opens WhatsApp |
| Choice | Framed options for 2 or 3 answers, a menu from 4 on |
| Field | Label above, 50 px high, error below in words |
| Status | Word first, colour second. Done, waiting and error only |
| Table row | 44 px in work areas, next step at the end |
| Message | Only for results that cannot be seen. One at a time |
| Empty state | What belongs here, and one action |
| Loading | Words and expected time first, then shapes |
| Dialog | Closes with Escape, the button and Back |

---

## 20. Implementation roadmap

Each phase can be released alone. Nothing starts before you approve it.

| Phase | Content | Depends on |
|---|---|---|
| **0. Today, no code** | Google listing ([TRU-01](#tru-01)). Holidays ([ADM-13](#adm-13)). Collect owner name, photo, year and GST number ([TRU-02](#tru-02)) | You |
| **1. Safety** | [TKT-01](#tkt-01), [TKT-02](#tkt-02), [TKT-04](#tkt-04), [WA-01](#wa-01), [WA-02](#wa-02), [TRV-02](#trv-02), [PAY-01](#pay-01), [TOOL-01](#tool-01), [ADM-11](#adm-11) | Nothing. [ADM-11](#adm-11) needs an API release |
| **2. Honest and clear** | [SRCH-01](#srch-01), [SRCH-03](#srch-03), [SRCH-04](#srch-04), [SRCH-05](#srch-05), [SRCH-13](#srch-13), [HOM-03](#hom-03), [AGT-02](#agt-02), [AGT-03](#agt-03), [ADM-02](#adm-02), [AUTH-02](#auth-02), [AUTH-05](#auth-05), all texts of section 14 | [AUTH-02](#auth-02) needs the API |
| **3. Decisions** | [SRCH-02](#srch-02), [SRCH-17](#srch-17), [AUTH-01](#auth-01), [TKT-03](#tkt-03), [ADM-09](#adm-09), [GRP-01](#grp-01), [ENQ-05](#enq-05) | Your answers in section 18 |
| **4. New look** | Design system, home page, quote page, header and footer, then all other public pages | Your choice of direction |
| **5. Work areas** | Leads, agent requests, My trips, counts in the menu, ticket from a lead | Phase 4 for the style |
| **6. Later** | Quote upload, tax split, filters, emails to agents, enquiry status | Approval and server work |

**After each phase:** run the existing Playwright suite, repeat the nine-width and accessibility checks, and add one test for each fixed defect.

**Measure before and after.** Today there are no numbers on visitors or drop-outs. The lead list already holds source, time and status. Counting leads per week by source, and the share answered in time, needs no tracking of visitors.

---

## 21. Three design directions

Each has a homepage you can open. They are single files outside the application. Forms in them send nothing. Fares are the real ones from 1 January 2027. Places for your photo and GST number are empty on purpose.

| File | Direction |
|---|---|
| [1-second-opinion.html](design-directions/1-second-opinion.html) | Premium, trustworthy consultancy |
| [2-one-counter.html](design-directions/2-one-counter.html) | Modern, conversion-focused platform |
| [3-the-desk.html](design-directions/3-the-desk.html) | Personal, warm, human |
| [4-app-screens.html](design-directions/4-app-screens.html) | My trips, agent requests and leads, with a switch for all three looks |

### Direction 1: The second opinion

![Direction 1](screenshots/direction-1-desktop.jpg)

| | |
|---|---|
| Philosophy | The page is a quote being read by someone on your side |
| Colours | Paper `#FDFBFB`, rosy grey `#F3ECEA`, ink `#2B1A17`, umber `#3C2420`, clay `#9C6448`, marigold `#F6C945` |
| Type | Rasa for headings, Mukta Vaani for text |
| Homepage | Marked quote, enquiry with what happens next, live fares, who reads it, payment rule, groups, address |
| Hero | The promise on the left. An example quote on the right, with unclear words marked and your question beside each |
| Search | A plain table of fares below the enquiry, with its own search page |
| Enquiry form | All fields in one view, with the three next steps beside them |
| Navigation | Four words and the phone number |
| Photography | One photo of the person who answers, at the desk, in daylight. No stock photos |
| Dashboards | White, thin lines, marigold only for "do this now" |
| Good | Shows your real difference. Uses the logo. Hard to copy. Little to build |
| Bad | Needs the owner's photo and name. Flight search comes second. Looks serious |
| Fits | Families with a package quote, older customers, people spending larger amounts |

### Direction 2: One counter

![Direction 2](screenshots/direction-2-desktop.jpg)

| | |
|---|---|
| Philosophy | One counter with three windows, and the fares right under it |
| Colours | White `#FCFDFF`, pale blue `#EEF3FD`, ink `#0F1B33`, your blue `#1340D8`, orange focus `#E07A00` |
| Type | Hind Vadodara for everything |
| Homepage | Counter, fares, what happens when you press Enquire, eight routes, three checks |
| Hero | A flat blue band with one line, and tabs for Search flights, Check my quote and Group trip |
| Search | In the first screen, in one row, with large city names. Conditions stand above the list |
| Enquiry form | One row per tab: four fields and a button |
| Navigation | Four words and the phone number |
| Photography | None needed |
| Dashboards | The same blue for the next step. Closest to today's screens |
| Good | Fastest to use. Keeps your blue. Smallest change for existing users |
| Bad | Looks most like a portal, where you compete on price. Does not use the logo's colours |
| Fits | Price-conscious travellers and agents |

### Direction 3: The desk

![Direction 3](screenshots/direction-3-desktop.jpg)

| | |
|---|---|
| Philosophy | You say your trip in one sentence, and someone at the desk answers |
| Colours | Clay `#7F432C`, dark clay `#6B3623`, deep brown `#2A1512`, peach `#FBEFE8`, marigold `#FFC247` |
| Type | Anek Latin, wide and narrow. It has a sister font for Gujarati |
| Homepage | Sentence form, opening hours, ready-made messages, team photo, fares, groups, payment rule, address |
| Hero | "Hi, I am ... and I want to go from Ahmedabad to ..." The gaps are the form fields |
| Search | A small table and a button, further down |
| Enquiry form | The sentence itself. It fills the same fields as today |
| Navigation | Logo, open or closed now, three links, phone number |
| Photography | One wide photo of the whole team |
| Dashboards | Light background with clay and marigold, rounder corners |
| Good | Warmest and most memorable. Feels like a conversation. Shows if you are open |
| Bad | The sentence form is unusual, and needs a test with older customers. Strong colour is tiring on long pages. Depends on a good team photo |
| Fits | Families, groups, and people who would rather talk |

### Recommendation: direction 1, with two parts of the others

**Choose "The second opinion".**

1. It is the only one that shows what you do better than a portal. Your fares matched Cleartrip's in my check, so price cannot carry the brand.
2. It makes your main action, "Check my quote", understandable without explanation.
3. It finally joins the site with your logo.
4. It works with one photo and the texts you already have.

**Take from direction 2:** the fare list with conditions on top, for `/search` and the route pages. **Take from direction 3:** "Open now, until 8 pm" in the header.

Choose direction 2 instead if most of your income comes from domestic flights. I do not have those numbers.

**How the previews were checked:** no sideways scrolling at 390, 1280 and 1440 px, and no accessibility findings by axe at 390 and 1440 px. Hallmark's linter reports no failures for directions 1 and 3 and for the app screens. Direction 2 keeps one: 96 words on one screen, where Hallmark allows about 80, because of the fare list. The photo places and the long sentence form in direction 3 are deliberate exceptions.

---

## 22. What could not be verified

| Item | Reason |
|---|---|
| Signed-in pages on the live site | They need a code sent to your mailboxes. I will not enter sign-in codes on the live site, so you would have to sign in yourself |
| Real emails, real tickets, real lead numbers | Nothing was sent or created |
| How many visitors leave, and where | No visitor numbers exist |
| iPhone and Android devices | Simulated in desktop browsers |
| Font weights in Safari | WebKit on Windows drew Inter very thin. This is probably the test browser, but please look at the site once on an iPhone |
| Screen readers | Not used |
| The WhatsApp assistant | Reviewed in the spec only |
| Internal tools beyond the first screen | Network was blocked to avoid real searches |
| Coupon edge of a fare range | Taken from the spec |
| Agent portals of competitors | They need an account |
| Travel facts on route pages | Not checked one by one |
| Legal questions: consent, PAN, privacy | Need a legal adviser |

---

## 23. Full issue list

| ID | Issue | Severity | Effort | Type |
|---|---|---|---|---|
| [TRU-01](#tru-01) | Google says the business is permanently closed | Critical | Small | Business decision |
| [TKT-01](#tkt-01) | The ticket form starts with the admin as passenger and recipient | Critical | Small | Functional defect |
| [WA-01](#wa-01) | The WhatsApp button covers the copy button of the account number | High | Small | Functional defect |
| [WA-02](#wa-02) | It also covers ticket downloads and the main coupon button | High | Small | Functional defect |
| [TRU-02](#tru-02) | No person, photo, GST number, founding year or review anywhere | High | Small | Business decision |
| [HOM-01](#hom-01) | Two forms compete on the home page | High | Medium | Usability |
| [HOM-02](#hom-02) | The headline speaks only to people who already hold a quote | High | Small | Usability |
| [SRCH-01](#srch-01) | The conditions of a fare stand below the last result | High | Small | Usability |
| [SRCH-02](#srch-02) | With a coupon, the two prices on a card do not add up | High | Medium | Functional defect |
| [SRCH-03](#srch-03) | A failed search is a dead end | High | Medium | Usability |
| [SRCH-04](#srch-04) | Back on a phone leaves the page instead of closing the dialog | High | Medium | Usability |
| [SRCH-17](#srch-17) | International trips leave without a trace | High | Medium | Business decision |
| [ENQ-01](#enq-01) | The quote itself cannot be sent with the enquiry | High | Large | Business decision |
| [QTE-01](#qte-01) | The page never shows what a checked quote looks like | High | Medium | Optional enhancement |
| [PAY-01](#pay-01) | The warning comes after the account numbers | High | Small | Usability |
| [AUTH-01](#auth-01) | Travellers must give PAN and address to see a ticket | High | Medium | Business decision |
| [AUTH-02](#auth-02) | "This account already exists" comes after all the work | High | Medium | Functional defect |
| [TRV-01](#trv-01) | The booking code is small and far down | High | Medium | Usability |
| [TRV-02](#trv-02) | A delayed flight disappears from the top | High | Small | Functional defect |
| [AGT-01](#agt-01) | My enquiries cannot be searched or filtered | High | Medium | Usability |
| [AGT-02](#agt-02) | A request is called enquiry, request and booking | High | Small | Usability |
| [AGT-03](#agt-03) | Expired fares still look valid | High | Small | Usability |
| [AGT-04](#agt-04) | Nobody tells the agent that something changed | High | Small | Business decision |
| [ADM-01](#adm-01) | Two leads fill a whole screen | High | Large | Usability |
| [ADM-02](#adm-02) | A new lead pushes the list down under the mouse | High | Small | Usability |
| [ADM-03](#adm-03) | The longest waiting lead is at the bottom | High | Medium | Usability |
| [ADM-09](#adm-09) | "Mark issued" is the strongest button before the fare is confirmed | High | Small | Business decision |
| [ADM-10](#adm-10) | Tickets are typed from scratch | High | Large | Optional enhancement |
| [ADM-11](#adm-11) | A normal coupon cannot be created | High | Small | Functional defect |
| [TKT-02](#tkt-02) | The ticket prints made-up numbers and names | High | Small | Functional defect |
| [TKT-03](#tkt-03) | Every ticket says it cannot be refunded | High | Medium | Business decision |
| [BRD-01](#brd-01) | The logo and the website belong to two companies | High | Large | Visual design |
| [BRD-03](#brd-03) | Most text is too small for older customers | High | Medium | Visual design |
| [TOOL-01](#tool-01) | A password is written into a page in the repository | High | Small | Functional defect |
| [SRCH-05](#srch-05) | A slow search shows grey shapes and no words | Medium | Small | Usability |
| [SRCH-06](#srch-06) | The Enquire button shows the WhatsApp logo but opens a form | Medium | Small | Usability |
| [SRCH-07](#srch-07) | Editing a search on a phone shows "Ahmed..." and "Mumb..." | Medium | Small | Usability |
| [SRCH-08](#srch-08) | Airport fields show the supplier's label and cut off the code | Medium | Medium | Usability |
| [SRCH-09](#srch-09) | Filters ask people to type what the page already knows | Medium | Medium | Usability |
| [SRCH-11](#srch-11) | The coupon appears in three places with two Apply buttons | Medium | Small | Usability |
| [SRCH-13](#srch-13) | A nearby airport is named only by its code | Medium | Small | Usability |
| [SRCH-14](#srch-14) | Nothing tells parents what to do with a baby | Medium | Small | Usability |
| [ENQ-02](#enq-02) | The confirmation is easy to lose | Medium | Small | Usability |
| [ENQ-03](#enq-03) | The trip form never asks what is needed | Medium | Medium | Usability |
| [ENQ-04](#enq-04) | "Copy the message instead" saves no lead | Medium | Small | Functional defect |
| [ENQ-05](#enq-05) | Four forms, two ways to ask for permission | Medium | Small | Business decision |
| [ENQ-06](#enq-06) | The contact form needs more than the enquiry does | Medium | Small | Usability |
| [ENQ-07](#enq-07) | The flight message reads like a printout | Medium | Small | Usability |
| [HOM-03](#hom-03) | After closing time the page makes two promises | Medium | Small | Usability |
| [HOM-04](#hom-04) | Every section has the same shape | Medium | Medium | Visual design |
| [HOM-07](#hom-07) | With train messages on, the only experience claim is about trains | Medium | Small | Business decision |
| [GRP-01](#grp-01) | The smallest group is 2, but the page speaks of weddings and parties | Medium | Small | Business decision |
| [GRP-02](#grp-02) | Useful tips come after the form | Medium | Small | Usability |
| [RTE-01](#rte-01) | Sample timetables will soon be out of date | Medium | Small | Usability |
| [RTE-02](#rte-02) | Sample data is presented as fact | Medium | Small | Usability |
| [RTE-04](#rte-04) | "Ask about this route" skips lead saving | Medium | Small | Business decision |
| [PAY-02](#pay-02) | Bank details have no page of their own | Medium | Medium | Usability |
| [PAY-03](#pay-03) | Nobody tells customers to add their enquiry number | Medium | Small | Usability |
| [CON-01](#con-01) | The page does not say whether you are open now | Medium | Small | Usability |
| [CON-03](#con-03) | No map, directions or photo of the office | Medium | Small | Optional enhancement |
| [LEG-01](#leg-01) | The privacy policy names two services that the site no longer matches | Medium | Small | Business decision |
| [NAV-01](#nav-01) | The trust pages are missing from the desktop menu | Medium | Small | Usability |
| [NAV-02](#nav-02) | There is no phone number in the header | Medium | Small | Usability |
| [NAV-03](#nav-03) | The footer is longer than the page above it | Medium | Small | Visual design |
| [NAV-05](#nav-05) | Messages cover the logo and menu, and pile up | Medium | Small | Visual design |
| [AUTH-03](#auth-03) | A correct code is reported as an error | Medium | Medium | Usability |
| [AUTH-05](#auth-05) | Signup accepts a phone number that cannot exist | Medium | Small | Functional defect |
| [AUTH-06](#auth-06) | Signup asks for the name twice | Medium | Small | Business decision |
| [TRV-03](#trv-03) | The next trip names only the destination | Medium | Small | Usability |
| [TRV-04](#trv-04) | Nothing explains where enquiries went | Medium | Small | Usability |
| [TRV-05](#trv-05) | The coupon is the loudest thing on the page | Medium | Small | Visual design |
| [CPN-01](#cpn-01) | Customers without a coupon are congratulated on "N/A" | Medium | Small | Functional defect |
| [AGT-05](#agt-05) | Expired and cancelled requests lead nowhere | Medium | Small | Usability |
| [AGT-06](#agt-06) | Payment sends agents out of their workspace | Medium | Medium | Usability |
| [AGT-07](#agt-07) | The hotel and package rate form is hidden at the end | Medium | Small | Usability |
| [AGT-08](#agt-08) | The rate form does not jump to the first mistake | Medium | Small | Functional defect |
| [AGT-09](#agt-09) | Agent results can only be sorted by price | Medium | Small | Usability |
| [ADM-04](#adm-04) | Writing on WhatsApp does not count as contact | Medium | Small | Usability |
| [ADM-05](#adm-05) | One arrow key changes a status | Medium | Small | Usability |
| [ADM-06](#adm-06) | The tabs show no numbers | Medium | Medium | Usability |
| [ADM-07](#adm-07) | On a phone the menu takes four rows and scrolls away | Medium | Small | Usability |
| [ADM-08](#adm-08) | Search works only by number or name | Medium | Medium | Usability |
| [ADM-12](#adm-12) | Settings have two Save buttons and no warning | Medium | Small | Usability |
| [ADM-13](#adm-13) | No holidays are set on the live site | Medium | Small | Business decision |
| [TKT-04](#tkt-04) | Two switches do not work with the keyboard, and one does nothing | Medium | Small | Functional defect |
| [TKT-05](#tkt-05) | The ticket does not look like your business | Medium | Medium | Visual design |
| [TKT-06](#tkt-06) | The dialog is called "Download ticket" but creates one | Medium | Small | Usability |
| [BRD-02](#brd-02) | Five decorative layers lie behind the hero | Medium | Small | Visual design |
| [BRD-04](#brd-04) | Green, amber and red mean too many things | Medium | Medium | Visual design |
| [BRD-05](#brd-05) | Corners, labels and weights follow no rule | Medium | Medium | Visual design |
| [A11Y-01](#a11y-01) | Small touch targets in the work areas | Medium | Small | Functional defect |
| [SRCH-10](#srch-10) | "3+ stops" hides flights with more than 3 | Low | Small | Functional defect |
| [SRCH-12](#srch-12) | The tax split arrives from the server but is never shown | Low | Small | Optional enhancement |
| [SRCH-15](#srch-15) | The same facts repeat on every card | Low | Small | Visual design |
| [SRCH-16](#srch-16) | The sticky search bar does not line up with the page | Low | Small | Visual design |
| [ENQ-08](#enq-08) | Three fields point to help text that does not exist | Low | Small | Functional defect |
| [HOM-05](#hom-05) | The airline strip looks clickable and says too much | Low | Small | Visual design |
| [HOM-06](#hom-06) | The closing blue band repeats the hero | Low | Small | Visual design |
| [GRP-03](#grp-03) | Radio buttons look different from the same choice elsewhere | Low | Small | Visual design |
| [RTE-03](#rte-03) | Times are one long line of digits | Low | Small | Usability |
| [CON-02](#con-02) | "Call or WhatsApp" only calls | Low | Small | Usability |
| [NF-01](#nf-01) | The 404 page offers no human | Low | Small | Usability |
| [NAV-04](#nav-04) | Security icons and badges prove nothing | Low | Small | Visual design |
| [AUTH-04](#auth-04) | One thing has four names | Low | Small | Usability |
| [AUTH-07](#auth-07) | The examples are John Doe and a rocket | Low | Small | Visual design |
| [TRV-06](#trv-06) | A sales condition stands next to finished trips | Low | Small | Visual design |
| [AGT-10](#agt-10) | Dialogs leave a bright strip at the top | Low | Small | Visual design |
| [AGT-11](#agt-11) | Prices float in the middle of phone cards | Low | Small | Visual design |
| [AGT-12](#agt-12) | A waiting applicant learns almost nothing | Low | Small | Usability |
| [ADM-14](#adm-14) | Cancelling has no way back on agent bookings | Low | Small | Usability |
| [WA-03](#wa-03) | "General enquiry" opens an empty chat | Low | Small | Functional defect |
| [WA-04](#wa-04) | The bubble pulses all the time in colours from nowhere | Low | Small | Visual design |
| [BRD-06](#brd-06) | A full blue screen appears before every work area | Low | Small | Visual design |
| [A11Y-02](#a11y-02) | Two contrast values are just below the limit | Low | Small | Functional defect |
| [A11Y-03](#a11y-03) | Spoken names differ from visible ones | Low | Small | Functional defect |
| [TOOL-02](#tool-02) | Five internal tools have five designs | Low | Medium | Visual design |
