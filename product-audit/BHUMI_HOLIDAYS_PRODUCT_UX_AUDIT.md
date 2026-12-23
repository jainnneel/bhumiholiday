# Bhumi Holidays: Product, Business and UX Audit

**Website:** https://www.bhumiholidays.in/
**Tested:** 23 December 2026, about 10:30–10:45 pm IST, as a guest and then signed in with the demo account
**Screens tested:** 360×800, 390×844, 412×915, 768×1024, 1366×768, 1920×1080, light and dark mode
**Not done:** no booking, payment, WhatsApp message, enquiry, new account or profile change was made. Source code was not opened.

**How to read the findings**

| Label | Meaning |
|---|---|
| **[V]** Verified observation | I saw it on the live site or on a named public page |
| **[J]** Customer experience judgment | My professional opinion of how a customer would react |
| **[H]** Business hypothesis | Plausible, but needs your sales data to prove |
| **[R]** Recommendation requiring validation | Try it small before you invest |

Personal details and the demo coupon code are covered with pink blocks in the screenshots.

---

## The 10 things that matter

If you read only this table, you have the audit.

| # | Do this | Why | Effort |
|---|---|---|---|
| 1 | **Fix your Google listing. Google Maps shows Bhumi Holidays as "Permanently closed"** at the same address as your website | The listing is **[V]**. A stranger checking you before paying is likely to stop there **[J]** | Owner task, no code |
| 2 | Check who can see the **"Get Ticket"** button | It lets the signed-in user type any PNR and price into a Bhumi-branded ticket **[V]**. If ordinary customers have it, it can be misused | Check today |
| 3 | Stop the results page jumping past the cheapest flights | Every form search I measured landed below the header and the first 2–3 flights **[V]** | S |
| 4 | Remove promises your own Terms contradict ("Instant confirmation", "confirm instantly") | The Terms say it is only a request until payment is verified and the ticket is sent **[V]** | S |
| 5 | Show baggage, cancellation charge and "separate PNR" **before** the enquiry | These decide a family booking, and today they are missing or at the bottom of a 28-screen page **[V]** | M |
| 6 | Put the business on the website: people, office photo, GST number, years in business, real reviews | There is no person, photo or About page anywhere **[V]** | S–M |
| 7 | Show one honest final price to everyone, and stop leading with the coupon | The coupon price was still higher than Google Flights on all three routes I compared **[V]** | M |
| 8 | Write a visible headline saying what you do and why a person helps | The homepage has no visible headline **[V]** | S |
| 9 | Build a proper **group and wedding quote** page | You say you "specialise" in groups, but only inside a contact-page FAQ **[V]** | S |
| 10 | Turn the account into **"My Trips"**, not "My Coupon" | Ticket downloads are the best thing in the account, and guests are never told about them **[V]** | M |

*Effort: S = fits in one week of your 10–15 hours. M = two to three weeks. L = more than a month.*

---

## A. Brutally Honest Executive Summary

**What it feels like.** A tidy flight-search tool built around a coupon. It does not feel like a travel agency with an office, a family behind it and hundreds of past customers. The homepage talks about coupons, OTP login and dark mode. It never introduces the people who will handle the customer's money. **[J]**

**Does it look established?** No. The address, phone, hours, terms and route pages are real and well written. But there is no photo, name, founding year, GST number, credential or review. Then Google says the business is permanently closed. **[V]**

![Google Maps shows the business as permanently closed](screenshots/competitors/google-maps-bhumi.png)

**Is it a gimmick?** The business is not. The presentation often is. The search works, returned results in about 3–7 seconds, and showed the same base fares as ixigo and EaseMyTrip on the flights I matched. The wrapping around it (locked coupon, "<30s to sign up", "Cancel anytime") makes a real service look like a template. **[J]**

**Would I use it?** As an existing customer who knows you: yes, to pick a flight and send it to you. As a stranger: I would look at the fares and book elsewhere. **[J]**

**Would I trust it with my money?** Not ₹50,000, and not today. The closed Google listing alone would stop me. **[J]**

**Strongest advantage.** A real person who answers, corrects mistakes and helps after booking. Large platforms are weakest exactly there: Goibibo's Trustpilot page shows 1.1 out of 5 from 797 reviews, with refunds and unreachable support as main themes ([source](https://www.trustpilot.com/review/goibibo.com)). Review sites attract unhappy customers, so treat this as a sign of the problem, not a measurement. **[V] + [J]**

**Biggest weakness.** You compete on price, where you are weakest, and stay quiet about service, where you can win. **[J]**

**Biggest missed opportunity.** Families and groups. A 12-person wedding booking needs a human, suits WhatsApp, and is awkward on a large portal. Today the words "Group Bookings" in your footer are not even a link. **[V] + [H]**

### Five-second test

| Question | Honest answer |
|---|---|
| What does it do? | Flight search. Clear from the form, not from any headline |
| Strongest selling point shown | "FREE coupon, up to 5% off" |
| Professional travel agency? | Not yet. It looks like flight-search software |
| Coupon website? | Partly. Coupon or signup prompts appear eight or more times on the homepage |
| Comparison platform? | Yes, this is the closest match |
| Affiliate site? | Slightly, because there is no visible owner |
| Software product? | Yes. "Features", "How It Works", "Get Started" is software-company navigation |
| AI-generated side project? | It has the look: blue gradient, icon cards, four stats, four steps, generic lines |
| Trustworthy enough to pay? | No |
| Established or new? | New |
| Travel, reliability, service? | Travel: yes. Reliability: weak. Service: barely |
| Ahmedabad identity? | Only in the prefilled airport and the footer address |
| Relevant beyond Ahmedabad? | The search works for other cities, but nothing says so |

Four identities compete: **coupon site** (gold bar, locked coupon), **software product** (navigation, dark mode, passwordless), **comparison site** (search and results) and **local agency** (footer address). The weakest voice is the true one.

![Homepage first screen: coupon and form, no headline](screenshots/01-home-1366-fold.png)

---

## Business model challenge: why should this website exist?

**The price check that changes the strategy.** All fares are for 22 January 2027, one adult, checked within about 15 minutes of each other. **[V]**

| Flight | Bhumi guest | Bhumi with the 4% demo coupon | Elsewhere |
|---|---|---|---|
| Ahmedabad–Delhi, IndiGo 6E-983, 07:40 non-stop | ₹6,800 | ₹6,528 | Google Flights ₹6,380. ixigo ₹6,800 with "Extra ₹415 Off" shown (₹6,385 if it applies) |
| Ahmedabad–Delhi (Hindon), IndiGo 6E-6267, 1 stop | ₹6,555 | ₹6,293 | ixigo and EaseMyTrip both ₹6,555 |
| Ahmedabad–Bengaluru, IndiGo 21:55 non-stop | ₹6,062 | about ₹5,820 (calculated) | Google Flights ₹5,799 |
| Ahmedabad–Mumbai, cheapest shown | ₹3,844 | about ₹3,690 (calculated) | Google Flights ₹3,636 |

![ixigo results for the same route and date](screenshots/competitors/ixigo-results.png)

**What this proves:** your base fares match the portals, and the coupon did not make you cheapest on any route I compared with Google.

**What it does not prove:** the final amount at payment. Google's booking screen failed to load, so I could not see who sells at that price. Airlines and portals may add a convenience fee; IndiGo publishes one on its [fees page](https://www.goindigo.in/information/fees-and-charges.html). If you add no fee, your final price could still be competitive. **Compare 10 real checkouts before claiming anything about price. [R]**

| # | Question | Answer |
|---|---|---|
| 1 | Why use Bhumi? | For a person who checks and looks after the booking. The site does not say this |
| 2 | Why search here, not Google Flights? | Today, no strong reason. Google has a date grid, price graph, tracking and "+1" arrival labels |
| 3 | Why WhatsApp, not instant booking? | Useful for families, groups, seniors, first-time flyers and changes. A disadvantage for one adult who knows the flight |
| 4 | Why create an account? | A 4% coupon and, hidden from guests, ticket downloads |
| 5 | Why share my email? | To receive a coupon. Mobile number is enough for a WhatsApp business |
| 6 | Why trust you? | The site gives an address and good Terms, but no people or proof |
| 7 | What is hard to copy? | Your existing customers, local reputation and personal accountability |
| 8 | Would I use it without the coupon? | Existing customers, yes. Strangers, not as it is presented now |
| 9 | Is human help shown as a benefit? | No. "Inquiry" feels like the booking engine is unfinished |
| 10 | Who does it attract? | Mostly discount seekers, because that is what it advertises **[H]** |
| 11 | Will people check prices here and book elsewhere? | Yes, easily. Full flight numbers and fares are shown with no reason to stay **[H]** |
| 12 | Does it create needless manual work? | Yes. Baggage, cancellation, fare validity and PNR questions all move to chat |
| 13 | Does it justify choosing a small agency? | No |
| 14 | Best lasting advantage? | Being the family's trusted flight desk: one person who knows the travellers and answers when something goes wrong |

### Positioning decision

| Option | Verdict |
|---|---|
| A. Discount platform | **Reject.** Bigger companies show larger offers, and each sale costs you margin |
| **B. Trusted, human-assisted flight booking** | **Primary.** True, useful, and hard for a portal to copy |
| C. Ahmedabad expert serving all India | **Use as proof.** Local roots make B believable |
| D. Personal concierge | Reject for now. Too much work on low-value tickets |
| E. Comparison platform | Reject. Google does it better, free |
| F. Group, family and complex trips | **Use as the growth wedge.** The need for a person is highest here |
| G. Combination | **B leads, C proves it, F grows it** |

**One-line positioning:** *Search live fares yourself. A real person in Ahmedabad checks, books and looks after your trip.*

---

## B. Website Scorecard

| Category | Score /10 | Reason |
|---|---|---|
| First Impression | 5 | Clean and quick to understand as flight search, but there is no headline and the coupon speaks first |
| Brand Identity | 3 | The logo is the only distinct element, and it becomes unreadable in dark mode and on dark backgrounds |
| Professional Appearance | 6 | Consistent and tidy, but looks like a template |
| Business Credibility | 2 | No people, photos, GST number or reviews, and Google says permanently closed |
| UI Design | 6 | Good spacing, buttons and contrast in light mode. Too many identical cards |
| User Experience | 5 | Searching is easy. Choosing a flight is hard |
| Mobile Experience | 6 | No sideways scrolling and large controls. Results are very long and landing position is wrong |
| Flight Search | 5 | Fast, but one-way only, and "Bombay" and "Baroda" give wrong airports |
| Flight Results | 3 | The page skips the cheapest flights, "Best Deal" misleads, and key facts are missing |
| Pricing Transparency | 4 | Per-person and total fares are clear. Baggage, charges and taxes are not |
| Coupon Strategy | 2 | Over-promoted, inconsistent, and did not beat Google's fares in my check |
| Guest Experience | 6 | Search and enquiry work without an account, which is right |
| Logged-in Experience | 4 | Ticket downloads are useful. The rest is a coupon and a search button |
| WhatsApp Booking | 5 | Flight details carry over. The message reads like an office form and next steps are missing |
| Payment Confidence | 3 | Good Terms and a "do not transfer elsewhere" warning, but no proof of who is being paid |
| Customer Acquisition | 3 | Strong route pages exist but are hidden. Nothing invites sharing |
| Customer Retention | 3 | No upcoming trips, saved travellers or reminders |
| Competitive Differentiation | 3 | The real difference, human help, is not explained |
| Business Sustainability | **Unverified** | I have no margin, cost, enquiry or booking numbers. Discounting from every sale is a risk until you know them |
| **Overall Experience** | **4** | A working product with a credibility and positioning problem |

---

## C. Top 15 Problems

Ranked by likely business impact and customer frustration.

| Rank | Problem | Evidence | Label |
|---|---|---|---|
| 1 | **Google Maps says "Permanently closed"** at your address. It has 5.0 stars from 4 reviews, and two different searches led to the same listing | [Screenshot](screenshots/competitors/google-maps-bhumi.png) | V |
| 2 | **"Get Ticket" is open to a signed-in user** and accepts a typed PNR, price and discount. I could not tell if the demo account has staff rights | [Screenshot](screenshots/85-get-ticket.png) | V, access unconfirmed |
| 3 | **Results open in the wrong place.** On mobile, a Goa search landed on ₹9,859 while the cheapest fare, ₹7,449, was off-screen above | [Mobile](screenshots/66-mobile-after-form-search.png), [desktop](screenshots/15-results-DEL-fold.png) | V |
| 4 | **Promises conflict with your Terms.** "Instant confirmation" against "a request, not a confirmed booking" | [Contact](screenshots/57-contact-instant-confirmation.png), [Terms](screenshots/53-terms.png) | V |
| 5 | **No human or business proof.** No About page, team, photo, GST number, credential or review | [Homepage](screenshots/02-home-1366-full.png) | V |
| 6 | **Baggage, refund and change charges are missing** from every result and from the enquiry | [Results](screenshots/16-results-DEL-cards.png) | V |
| 7 | **"Separate PNRs per person" is hidden** below all results. Families can be split across bookings without realising | Bottom of results; also on the [dashboard](screenshots/81-dashboard.png) | V |
| 8 | **"Best Deal" is simply the first row.** For Delhi it recommends an 11h15 trip to Hindon to save ₹245 over a 1h35 non-stop to Delhi | [Screenshot](screenshots/16-results-DEL-cards.png) | V |
| 9 | **The main sales message is a discount that does not win.** See the price table above | Price check | V + J |
| 10 | **A wrong coupon blocks the whole search.** "TEST123" shows as "applied", then the page says "Search Failed" and shows no flights | [Applied](screenshots/40-home-fake-coupon.png), [failed](screenshots/41-tomorrow-fake-coupon-results.png) | V |
| 11 | **International searches give a false answer.** Dubai can be selected, then "No flights available for this route and date". The WhatsApp link for international trips sits above the form, not in that message | [Screenshot](screenshots/46-intl-search.png) | V |
| 12 | **Group bookings cannot be found.** The footer text is not a link, and there is no group page or form | [Homepage](screenshots/02-home-1366-full.png) | V |
| 13 | **Common city names fail.** "Bombay" offers only Navi Mumbai. "Baroda" offers airports abroad, not Vadodara. "Cochin" shows nothing | [Bombay](screenshots/12-airport-Bombay.png), [Baroda](screenshots/12-airport-Baroda.png) | V |
| 14 | **Overnight arrivals have no "+1 day".** A 22:30 flight arriving 00:05 looks like the same date | [Screenshot](screenshots/17-results-DEL-overnight.png) | V |
| 15 | **After hours, the site is silent.** At about 10:35 pm nothing said the office was closed or when a reply would come | Enquiry flow | V |

---

## Coupon strategy audit

**What is actually offered [V]**

| Place | What it says |
|---|---|
| Homepage | "Up to 5% off", fares of ₹2,500+, maximum ₹5,000 |
| Homepage statistics | "5% off with coupon" ("up to" is missing) |
| Terms | Up to 5%, ₹2,500 or more per person, maximum ₹5,000 |
| Demo account | **4% off, minimum ₹1,000**, maximum ₹5,000 |

**Direct answers**

- **Too aggressive? Does it dominate?** Yes. It appears above the search form, in the header, statistics, a full section, the benefits, the steps, the final banner and the footer. **[V]**
- **Does it look desperate?** Somewhat. A blurred "Unlock" card is a trick people associate with low-quality offers. **[J]**
- **Does "up to 5%" mislead?** It invites people to expect 5%. My account got 4%. **[V]**
- **Are the limits clear?** Shown in the coupon section but not beside the main offer. The ₹5,000 maximum sounds generous, yet needs a ₹1,00,000 fare at 5%. **[V]**
- **Is the saving clear?** After login, yes. "Save ₹272" with the old price struck out is the best part of the coupon. Rupees work better than percentages. **[V] + [J]**
- **Is registration justified?** Not by ₹272 alone. Signup has four steps (email, verify, profile, billing) while the homepage promises 30 seconds. **[V] + [J]**
- **Is it exclusive?** No. When I opened the signed-in results link in a clean browser without logging in, the discounted fares appeared. **[V]**
- **How does it compare with other offers?** Poorly. On the same evening I saw 12% bank-card offers on ixigo, 12% for new users on EaseMyTrip and 7% on selected HDFC cards on Cleartrip. All carry conditions. **[V]**

![After login, savings are shown clearly in rupees](screenshots/84-results-loggedin.png)

**Six models compared** (my judgment, not data)

| Model | Acquisition | Registration | Conversion | Trust | Repeat business | Operations | Profit risk |
|---|---|---|---|---|---|---|---|
| 1. Personal coupon (today) | Low | Medium | Low | Low | Low | Medium | Medium |
| 2. Best fare applied for everyone | Medium | Low | High | High | Medium | Low | Higher: everyone gets it |
| 3. Member and guest prices | Medium | High | Medium | Medium | Medium | Medium | Medium |
| **4. Final price, no registration** | Medium | Low | **High** | **High** | Medium | **Low** | Depends on your margin |
| **5. Benefit after first booking** | Low | Medium | Low | Medium | **High** | Medium | **Lower: paid only to real customers** |
| **6. Service benefits, not discounts** | Medium | Medium | Medium | **High** | **High** | Higher | **Lowest** |

**Recommendation: 4 for new customers, 5 for returning customers, 6 as the main message.**

- Show one final price to everyone. The line under it should read *"No extra fee from us"*, but only if that is always true.
- Send a fixed rupee thank-you after the first trip, for example "₹200 off your next booking". Set the amount from your real margin.
- Before changing anything, write down for your last 20 bookings: fare, what you earned, discount given and time spent. **If a 4% discount leaves you nothing after your time, stop it immediately.** **[R]**

---

## D. Functionality Decision Matrix

| Feature | Decision | Customer value | Business value | Reason |
|---|---|---|---|---|
| Live flight search | **KEEP** | High | High | Fast, works without login |
| Results list | **REDESIGN** | High | High | Fix landing position, missing facts and length |
| "Best Deal" badge | **REDESIGN** | Negative now | Medium | Replace with "Cheapest", "Fastest" and "Cheapest non-stop" |
| Airport search | **REDESIGN** | High | High | Must understand Bombay, Baroda and Cochin |
| Child selector | **REDESIGN** | High | High | Define child age and explain infants |
| One-way only | **REDESIGN** | High | High | At minimum add "Need a return? We'll quote both" |
| WhatsApp enquiry | **REDESIGN** | High | High | Right idea, wrong form and message |
| Different-airport warning | **KEEP** | High | High | Honest and useful. Move it beside the arrival airport |
| Personal coupon | **SIMPLIFY** | Low | Unproven | Apply quietly. Stop leading with it |
| Coupon entry box | **MOVE TO SECONDARY POSITION** | Low | Low | An empty coupon box makes people hunt for codes |
| OTP login | **KEEP** quietly | Medium | Medium | Useful, but not a reason to choose an agency |
| Four-step signup | **SIMPLIFY** | Low | Medium | Ask for billing details, PAN and GST only when needed |
| Dashboard | **REDESIGN** | Low | Medium | Lead with trips |
| My Tickets download | **KEEP** and promote | High | High | Your best account feature |
| "Get Ticket" on results | **REMOVE** for customers | Negative | Risk | Keep it only for staff |
| Dark mode | **MOVE TO SECONDARY POSITION** | Low | None | Harmless as a setting, but the logo breaks |
| Popular routes | **REDESIGN** | Medium | High | Good pages behind plain cards |
| Route guides | **KEEP** and promote | High | High | Best content on the site |
| Statistics strip | **REMOVE** | None | None | No proof of anything |
| Airline strip | **SIMPLIFY** | Low | Low | One line of text is enough |
| "Get flying in 4 steps" | **REDESIGN** | Medium | High | Must show the real booking process |
| International enquiry | **REDESIGN** | High | High | Replace the false "no flights" answer with a quote request |
| Contact form | **MERGE** | Low | Low | It opens WhatsApp anyway. Merge with the WhatsApp card |
| Bank details page | **MOVE TO SECONDARY POSITION** | Medium | Medium | Keep for verification, away from first contact |
| Floating WhatsApp menu | **SIMPLIFY** | High | High | Add "Group". Stop it covering results on mobile |

---

## E. Gimmick Removal List

A customer spending ₹10,000 on a flight does not choose an agency for dark mode or passwordless login. They ask: *is this price real, what happens if my plan changes, and who will answer the phone?*

| Element | Why it feels gimmicky | Recommended action |
|---|---|---|
| Dark Mode as a "Why Bhumi" reason | No link to travel or trust | **REMOVE** the card. Keep the switch quietly after fixing the logo |
| "Passwordless Auth" | Developer language | **REMOVE** the card. Keep the login method |
| OTP login | Not a gimmick | **KEEP**, do not advertise |
| "<30s to sign up" | Nobody buys for this, and signup has four steps | **REMOVE** |
| Blurred "Unlock Your Free Coupon" | Artificial mystery | **REMOVE** |
| "6 Airlines covered" | Ordinary for any flight site | **MERGE** into one line near search |
| Statistics strip | Looks like proof but proves nothing | **REMOVE**. Use real facts, such as years in business, if you can support them |
| Six feature cards | Three are about software or coupons | **REDESIGN** as three service promises |
| "Best Deal" badge | Awarded to the first row, even a poor choice | **REDESIGN** |
| "1 seat left" labels | Not automatically a gimmick. Useful if it comes from the airline | **KEEP** only if accurate. Say "at this fare" |
| Repeated coupon sections | Eight or more prompts | **MERGE** into one small line |
| Blue gradients, waves, faint plane | Common template styling | **SIMPLIFY** |
| Rounded cards and icons everywhere | Everything looks equally important | **SIMPLIFY** |
| Animations | I saw nothing harmful | **KEEP** as they are, add no more |
| "Trust to Satisfaction" | Unclear, and says nothing specific | **REMOVE** |
| "Cancel anytime" | Subscription wording. Dangerous near flight tickets | **REMOVE** today |
| Repeated "Get Started" buttons | Software wording, no clear outcome | **REMOVE** |
| Steps "Create Account" and "Receive Coupon" | They contradict "No account needed" | **REDESIGN** with the real process |

| Useful | Worth advertising | Available quietly | Remove |
|---|---|---|---|
| Search, filters, airport warnings, ticket download | Human check before payment, help after booking, group quotes, airport guides | OTP login, dark mode, coupon | Stats strip, locked coupon, "Cancel anytime", feature cards about software |

---

## F. Page-by-Page UI/UX Audit

| Page | Existing problem | Recommended change | Priority |
|---|---|---|---|
| Homepage | No visible headline, and the coupon comes first ([view](screenshots/01-home-1366-fold.png)) | Section K | Critical |
| Results | Lands past the cheapest flights ([view](screenshots/15-results-DEL-fold.png)) | Always open at "83 flights found" and the first flight | Critical |
| Results | Delhi search showed 83 flights on one page of about 28 screens. No sorting by time or duration | Show 15–20, then "Show more". Add sort by price, duration and departure | High |
| Results | Filters have a free-text airline box, and "morning" finds nothing ([view](screenshots/22-filter-empty.png)) | Buttons: Non-stop, Morning, Afternoon, Evening, Night, Airline | High |
| Results | No baggage, change or cancellation facts | One line on every card, details on tap | Critical |
| Enquiry window | No price, no next step, no reply time ([view](screenshots/20-inquiry-filled.png)) | Show price and "What happens next". Ask for one name and mobile | Critical |
| Contact | Opens with three cards repeating what the WhatsApp button offers. Office proof is missing ([view](screenshots/50-contact-fold.png)) | Office photo, map, names, live "Open now / Opens 9 am" | High |
| Contact | "Instant confirmation · Best price" ([view](screenshots/57-contact-instant-confirmation.png)) | Replace with the true process | Critical |
| Signup | Four steps, including billing ([view](screenshots/52-signup.png)) | Mobile or email, then name. Nothing else | High |
| Login | Clear and simple ([view](screenshots/51-login.png)) | Keep. Say what you get: "Your tickets and trips" | Low |
| Dashboard | Coupon takes the top third ([view](screenshots/81-dashboard.png)) | Next trip first, then tickets, then rebook | High |
| Route pages | Very good advice, hard to find ([view](screenshots/55-route-goa.png)) | Link them from airport search and results. Add the lowest fare found | High |
| Terms | Plain and honest ([view](screenshots/53-terms.png)) | Keep. Add the separate-PNR rule, refunds and a named complaints contact | High |
| Privacy | Clear, including the use of AI for some WhatsApp replies ([view](screenshots/54-privacy.png)) | Keep. Collect less at signup | Medium |
| Error: today's date | "Search Failed" with no help ([view](screenshots/42-results-today.png)) | "We couldn't find a flight for tonight. Call us or see tomorrow" | High |
| 404 page | Fine ([view](screenshots/56-404.png)) | Leave it | None |

### Homepage, section by section

| Section | Deserves to exist? | Useful / repetitive | Decision |
|---|---|---|---|
| Header | Yes | "Contact" appears twice. Nothing for Groups, International or My Trips | **Redesign** |
| Logo | Yes | Distinct brown mark, but hard to read when dark on dark or blue | **Redesign** a light version |
| Hero | Yes | Form is in the right place. Empty of meaning around it | **Redesign** |
| Headline | Yes | Not visible at all | **Create** |
| Search form | Yes | Large, clear and above the fold | **Keep** and extend |
| Coupon bar | No | Interrupts the main task | **Move** to one small line |
| Statistics | No | Uses space, proves nothing | **Remove** |
| Airlines | Barely | Colour tiles with codes, not useful for choosing | **Merge** into one line |
| Popular routes | Yes | Flight time only, no fare | **Redesign** |
| Coupon section | No | Repeats the coupon bar | **Remove** |
| Why Bhumi | Yes | Answers the wrong question | **Redesign** |
| Four steps | Yes | Leaves out fare check, payment and ticket | **Redesign** |
| Final banner | No | Repeats signup | **Remove**, replace with a help block |
| Footer | Yes | Good address. Several services are plain text | **Redesign** |
| WhatsApp button | Yes | Easy to find | **Keep**, add Group |

### Visual design

| Aspect | Assessment |
|---|---|
| Typography and hierarchy | Clean and readable. The largest text is about coupons, so the hierarchy sells the wrong thing |
| Colour | Bright blue gradient has no link to the brown logo. The brand has two personalities |
| Spacing | Comfortable but wasteful. The homepage is about 4,480 px tall on desktop and over 8,200 px on mobile |
| Consistency | Good. Buttons and cards match throughout |
| Icons and images | Many icons, no photographs |
| Accessibility | Good contrast in light mode. In dark mode the logo text disappears ([view](screenshots/71-dark-contact.png)) |

**What it resembles, strongest first:** software landing page → AI-made template → flight-search tool → coupon site → fintech app → travel agency. The gradient hero, "Get Started", icon cards, four statistics and four steps create that order. **[J]**

**Visual direction: a trusted neighbourhood office, made digital.**

- Take the main colour from the logo: warm brown with off-white. Use one blue or green only for action buttons.
- Use photographs only where they prove something:

| Asset | Where | Purpose |
|---|---|---|
| Office front with name board | Homepage trust block, Contact | Shows the business exists |
| The person who answers WhatsApp, with first name | Enquiry window, homepage | The customer knows who is replying |
| Photo inside the office | About page | Matches what visitors will see |
| Simple airport map for Goa, Delhi and Mumbai | Route pages, results | Prevents a wrong-airport booking |

Avoid stock photos of beaches and smiling models. They would make you look less real.

---

## Flight search and results

**Search [V]**

| Item | Result |
|---|---|
| Airport search | Delhi, Bangalore, Calcutta, Trivandrum and Surat work. Bombay, Baroda, Cochin, Mopa and Noida do not |
| Swap button and calendar | Work. The calendar has no fares |
| Passengers | Up to 9 adults and 9 children. No infant option, child age or group message |
| Trip type | One-way only |
| Changing a search | Possible from the top bar. Going back returns to Ahmedabad–Mumbai |
| Loading | About 3–7 seconds, with clear feedback |
| Errors | Polite but unhelpful. No phone or WhatsApp option |

**Can a customer answer these from the results page?**

| Question | Today |
|---|---|
| Which flight should I choose? | **No.** "Best Deal" can point to the worst option |
| Why is one more expensive? | **No** |
| What is included? | **No.** No baggage or meal information |
| What will I actually pay? | **Partly.** Total shown, but nothing about fees or taxes |
| Can I cancel? | **No** |
| How much baggage? | **No** |
| What happens after I select it? | **No** |
| Is the fare guaranteed? | **Only at the very bottom**, after every flight |
| Does it suit me? | **Partly.** Times and stops are clear. Layover city and next-day arrival are missing |

For comparison, EaseMyTrip shows for the same IndiGo flight: 7 kg cabin and 15 kg check-in baggage, cancellation from ₹4,299 and date change from ₹3,499 ([view](screenshots/competitors/easemytrip-results.png)). **On a ₹6,555 ticket, a ₹4,299 cancellation charge matters more to the customer than a ₹262 coupon.** Showing that openly is exactly how an honest agency can stand out. **[J]**

**Recommended result card**

```
IndiGo 6E-983 · Non-stop                         CHEAPEST NON-STOP
07:40  Ahmedabad  ──── 1h 35m ────  09:15  Delhi (DEL)
Cabin 7 kg · Check-in 15 kg · Cancellation from ₹X · Date change from ₹Y
₹6,800 per person · ₹20,400 total for 3
[ Request booking ]      Share
We confirm the fare on WhatsApp before you pay.
```

Use only figures your supplier confirms for that fare. If a figure is unknown, write "We'll confirm before you pay".

**Questions you answer on chat that the page should answer:** baggage, cancellation charge, date-change charge, infant fare, one or separate PNRs, fare validity, payment method, time to receive the ticket.

---

## WhatsApp experience

**What works [V]:** the flight, date, fare and passenger details carry over, the number is visible, and no account is needed.

**What does not [V]:**

- Every passenger's name is required before anyone has confirmed the fare. For 12 people that is 24 name boxes.
- Email **and** mobile are compulsory, though the customer is already on WhatsApp.
- The window shows no price, reply time or next step. After sending, it simply closes.
- The message has no greeting and includes empty lines such as "PAN Card: N/A" and "GST Number: N/A".

**The six stages are not explained:**

| Stage | Does the site explain it? |
|---|---|
| Selecting a flight | Yes |
| Requesting a quote | No |
| Sending an enquiry | Partly ("Inquiry") |
| Confirming the fare | Only in Terms |
| Paying | Contact page and Terms |
| Receiving a confirmed ticket | Only in Terms |

**Best button wording**

| Option | Verdict |
|---|---|
| Book Now | **No.** Nothing is booked |
| Book via WhatsApp | Acceptable, but sounds finished |
| Confirm Fare | Accurate, but sounds like a price check only |
| **Request booking** | **Use this**, with the line "We confirm the fare before you pay" |
| Inquiry (today) | Replace. It is vague and more American than Indian English ("Enquiry") |

**Improved message**

```
Hi Bhumi Holidays, please help me book this flight.

IndiGo 6E-983, Fri 22 Jan 2027
Ahmedabad (AMD) 07:40 → Delhi (DEL) 09:15, non-stop
2 adults, 1 child (age: __)
Fare seen: ₹6,800 per person, ₹20,400 total (23 Dec, 10:31 pm)

My name: __________
Please confirm the final price, baggage and cancellation charge.
```

Collect full names, email and GST details only after the customer accepts the fare.

**Show this after sending:** *"Your request has reached WhatsApp. We'll check the fare and reply. Office hours: Mon–Fri 9–8, Sat 9–6, Sun 10–4. Nothing is booked until you approve the price and receive your ticket."*

**Fewer repeated chats:** save quick replies for baggage, cancellation, payment details and ID names. Ask for passenger names in one message, in a fixed format.

**How WhatsApp becomes an advantage:** promise three things a portal does not. A named person replies. They tell you the cancellation cost before you pay. The same chat works if the flight changes. **[J]**

---

## Trust, payment and customer confidence

*Imagine sending ₹50,000 to an agency you found an hour ago.*

| Check | Result |
|---|---|
| Address, phone, email, hours | **Present** and clear |
| Google listing | **Harmful.** Permanently closed |
| Company background, owner, years | **Missing** |
| GST registration number | **Missing** |
| Travel credentials (IATA or others) | **Not shown.** Add only what you truly hold |
| Genuine reviews | **Missing.** Four exist on Google, all 5 stars, about 3–4 years old |
| Bank details | Present, with a good warning. Published to everyone, before any relationship exists |
| Verification of payment instructions | **Partial.** Customers can compare against the page, but are not told to |
| When is a ticket confirmed? | Clear in Terms, contradicted on Contact |
| What if the fare rises? | Clear in Terms: you can accept or not. Not shown before the enquiry |
| Refunds and cancellation | Covered briefly in Terms: airline rules apply, and you state every charge first. No steps, times or example costs |
| Complaints | No named person or escalation step |
| Terms and Privacy | **Good.** Better written than most small agencies |

**What could make a genuine business look suspicious [J]:** a closed Google listing, no named person, bank transfer to an unfamiliar name, "Best price" beside "Instant confirmation", and a locked coupon asking for email.

**Trust measures using what you already own**

1. Restore the Google listing and ask 20 real customers for honest reviews. Offer nothing in return.
2. Publish the GST number, legal business name and founding year.
3. Add one office photo and one photo of the person who replies.
4. Create a **"How payment works"** page: we confirm the fare → we send the amount and account name → you check it matches this page → you pay → we send the airline PNR → **you check the PNR on the airline's own website**. That last step is the strongest free proof you can offer.
5. Match the bank account name to the legal name on the site, or explain the difference.
6. Offer a call or an office visit for larger payments.
7. Explain refunds honestly. In February 2026 the DGCA said airlines carry the responsibility for refunds on tickets bought through agents, and must complete them within 14 working days ([source](https://www.newsonair.gov.in/dgca-revises-ticket-refund-rules-for-airlines)).
8. The same announcement describes a 48-hour free cancel-or-change window, with conditions, and links it to booking directly on the airline's website. **Ask your supplier whether your tickets qualify, and tell customers the answer.** **[R]**

---

## Mobile experience

| Size | Result |
|---|---|
| 360, 390, 412 px | Search button visible on the first screen. No sideways scroll. Airport names are cut off ([view](screenshots/60-home-390.png)) |
| 768 px | Works well ([view](screenshots/60-home-768.png)) |
| 1366, 1920 px | Works well. Wide empty areas on 1920 ([view](screenshots/60-home-1920.png)) |

**Problems [V]**

- After a form search the list opens part-way down, past the cheapest fares.
- The fixed search bar covers about 235 of 844 px, over a quarter of the screen.
- "2 pax" is shown for two adults and one child. The child is hidden.
- The floating WhatsApp button covers arrival times and part of the "Inquiry" button ([view](screenshots/86-guest-opens-shared-link.png)).
- Small targets: swap button 36×36 px, "Get it free" 28 px tall, "Have a coupon code?" 24 px tall.
- The results page is about 20,400 px long.

![Mobile: a Goa search opened on ₹9,859 while ₹7,449 was above, off-screen](screenshots/66-mobile-after-form-search.png)

**Could a non-technical person aged 45–65 use it alone?** They could search. Text and buttons are large enough. They would probably struggle to choose, because 80+ flights appear with no guidance. Many would stop at the form asking for full names and email. A visible "Call us" button beside "Request booking" would help them most. **[J]**

**Mobile changes, in order:** correct landing position → collapse the search bar to one line ("AMD → DEL, 22 Jan, 3 travellers, Edit") → show 15 flights → move the floating button when results are open → add "Call".

---

## Copywriting audit

Terms, privacy and route pages are well written. The homepage and contact page are not at the same level.

| Current text | Recommended text | Reason |
|---|---|---|
| *(no visible headline)* | Search flights. Book with a real person in Ahmedabad. | Says what you do and why you differ |
| Trust to Satisfaction | *(remove)* | Unclear English, no meaning |
| FREE coupon, up to 5% off, sign up in 30 seconds | *(remove from the top)* | Discount should not be the first message |
| Best price | We'll recheck the fare before you pay | You cannot prove "best" |
| Instant confirmation | Confirmed when we send your airline PNR | Matches your Terms |
| Confirm instantly | We'll confirm the fare on WhatsApp | True |
| Live fares / Live prices | Fares checked at 10:31 pm. We confirm before you pay | Says how fresh the price is |
| Lowest fares | Sorted by lowest fare | A fact, not a claim |
| No stale data, no checkout surprises | If the fare changes, we ask you first | Honest and stronger |
| Exclusive coupon | Thank-you offer for returning customers | It is not exclusive today |
| 5% off with coupon | You save ₹272 | Rupees are clearer |
| Free signup / Get Started Free | See your trips and tickets | States the benefit |
| Passwordless Auth | *(remove)* | Technical wording |
| Dark Mode: beautiful, eye-friendly | *(remove)* | Irrelevant to booking |
| Inquiry | Request booking | Clear action |
| Send Flight Inquiry | Request this flight | Friendlier |
| Send a full flight inquiry to our team in one tap. Done. | We check the fare, you approve, then we book | Shows the real process |
| Secure OTP login | *(remove from sales areas)* | Not a buying reason |
| Cancel anytime | *(remove)* | Could be read as free ticket cancellation |
| Typically reply within minutes | Replies during office hours. Closed now? We'll reply after 9 am | Sets a promise you can keep |
| Search Failed | We couldn't load flights. Try again, or WhatsApp us your route | Gives a next step |
| No flights available for this route (international) | We book international flights personally. Send your dates for a quote | Corrects a false answer |
| Separate PNRs per person at quoted fare | This fare is booked separately for each traveller. Want everyone on one PNR? We'll quote it | Plain words, shown before the enquiry |
| 3 seats left | 3 seats left at this fare | More accurate. More seats may exist at a higher fare |

"Book now", "Secure payment" and "No hidden charges" were not a problem on the pages I read. If you add "No hidden charges", list every fee you charge beside it.

---

## G. Guest vs Logged-in Experience

| Functionality | Guest experience | Logged-in experience | Meaningful additional value | Recommendation |
|---|---|---|---|---|
| Flight search | Full | Same | None | Keep open to all |
| Fare | Normal fare | 4% lower, saving shown in ₹ | ₹262–₹315 per person on Delhi | Give everyone one final price |
| Enquiry form | Type everything | Email and mobile filled. **Name is not** | Small | Fill in saved travellers |
| Homepage | Signup prompts | **Same signup prompts**, "Create Account" and "Free coupon" | None | Personalise or remove |
| Ticket downloads | Not mentioned | Three past tickets listed | **High** | Promote. Show travel date and traveller |
| "Get Ticket" | Not available | On every result | Negative | Staff only |
| Upcoming trips | None | None | None | Build first |
| Recent searches | None | None | None | Remember the last search, no login needed |
| Saved travellers | None | None | None | Build second |
| Enquiry history | None | None | None | WhatsApp already keeps it |
| Notifications | None | None | None | Use WhatsApp, with consent |
| Profile | None | Visible, not editable on the dashboard | Low | Allow edits |

![Dashboard: coupon first, tickets below](screenshots/81-dashboard.png)

**The 12 questions**

1. **Meaningful value after login?** A little: small savings and ticket downloads.
2. **Personalised homepage?** No. It still asks a signed-in customer to create an account.
3. **Useful dashboard?** Only the tickets.
4. **Empty or unnecessary?** Close to empty for a customer without tickets.
5. **Is the coupon the only reason to register?** As advertised, yes.
6. **A reason to return?** Only to download a ticket.
7. **Easier future bookings?** Slightly.
8. **Mature product?** No.
9. **Unnecessary cards?** The large coupon card and the repeated search button.
10. **What would justify registration?** All tickets in one place, saved family names, faster rebooking and trip reminders.
11. **Same value without forcing registration?** Yes, for search, price and enquiry.
12. **What should they see first?** *"Your next trip: Delhi, Fri 22 Jan, 07:40. PNR, ticket, web check-in and one tap to message us."*

**Recommended account for a small agency:** Next trip → My tickets → My travellers → Book this again → Message us. Create the account *for* customers at their first booking, using the number they already gave you, instead of asking strangers to register.

---

## H. Customer Journey Analysis

### Journey 1: First-time customer, Ahmedabad to Delhi

| | |
|---|---|
| **Objective** | Understand the business, choose a flight, reach WhatsApp |
| **Actual experience** | 83 flights in a few seconds. The page opened past the top fares. "Best Deal" was an 11h15 trip to Hindon |
| **Steps** | About 6: destination, date, search, Inquiry, details, send |
| **Confusing** | Landing position, "Best Deal", what "Inquiry" does |
| **Missing** | Baggage, cancellation, who replies and when |
| **May leave at** | Results list; name, email and mobile form |
| **Recommended** | Search → three clear picks (cheapest, cheapest non-stop, fastest) → request with one name → reply with final price |
| **Business impact** | High. This is the core sale. Registration is not needed, which is right |

### Journey 2: Price-sensitive customer, Ahmedabad to Bengaluru

| | |
|---|---|
| **Objective** | Cheapest suitable flight, and a real saving |
| **Actual experience** | 108 flights, lowest ₹6,062 at 21:55, arriving 00:10 the next day. Coupon saving would be about ₹242. Google showed ₹5,799 |
| **Steps** | About 6 as a guest. Add a four-step signup for the coupon |
| **Confusing** | "Up to 5%" on the site, 4% in the account |
| **Missing** | "+1 day", time filters, final price without signup |
| **May leave at** | Signup, or after checking Google |
| **Recommended** | Final price at once, then "Seen it cheaper? Send us the screenshot" |
| **Business impact** | Low to medium. Do not design the business around this customer |

### Journey 3: Family, two adults and one child

| | |
|---|---|
| **Objective** | One total price and one booking for the family |
| **Actual experience** | Total ₹18,186 shown clearly. The child pays the adult fare. No infant option |
| **Steps** | About 8, including six name boxes |
| **Confusing** | Child age, "2 pax" on mobile, separate PNRs |
| **Missing** | Infant fare, baggage, seating together, cancellation cost for three people |
| **May leave at** | Passenger selection, if travelling with a baby |
| **Recommended** | "Child 2–11, Infant under 2" → price both ways: separate PNRs or one PNR → one lead name |
| **Business impact** | **High.** Families need help most. Discovering separate PNRs after paying would damage trust |

### Journey 4: Flexible dates, Ahmedabad to Mumbai

| | |
|---|---|
| **Objective** | Find a cheaper day |
| **Actual experience** | 22 January from ₹3,844, 27 January from ₹4,245. Each date needs a new search |
| **Steps** | 3 more for every date |
| **Confusing** | Nothing. It is just slow |
| **Missing** | Any nearby-date price. ixigo, EaseMyTrip and Google all show one |
| **May leave at** | The second or third date |
| **Recommended** | First step: "Flexible? Tell us your dates and we'll send the three cheapest" |
| **Business impact** | Medium. A fare calendar only brings you level with others |

### Journey 5: Ahmedabad to Goa

| | |
|---|---|
| **Objective** | Choose the right Goa airport |
| **Actual experience** | Typing "Goa" shows GOI and GOX with no guidance, plus Genoa. A search for GOX put a flight to GOI first. A clear warning appears on such cards |
| **Steps** | About 6 |
| **Confusing** | Which airport is near which beach |
| **Missing** | Your own excellent Dabolim and Mopa guide is not linked here |
| **May leave at** | Airport choice |
| **Recommended** | "Goa, any airport" as the first option, then "Mopa: North Goa. Dabolim: South Goa" with a link to the guide |
| **Business impact** | **High for the effort.** You already have the content |

### Journey 6: Last-minute traveller

| | |
|---|---|
| **Objective** | Fly today or tomorrow |
| **Actual experience** | At about 10:35 pm, today showed "Search Failed" on two routes. Tomorrow showed 86 flights from ₹7,625 |
| **Steps** | About 6, then waiting |
| **Confusing** | Is the site broken, or are there no flights left? |
| **Missing** | Office status, reply time, phone option |
| **May leave at** | Immediately. Waiting until morning is not possible for them |
| **Recommended** | For departures within 24 hours: "Urgent? Call us" during hours. After hours: "We open at 9 am. For tonight's flight, book directly with the airline" |
| **Business impact** | Low revenue, but good for trust. Sending someone to the airline honestly is remembered |

### Journey 7: Returning signed-in customer

| | |
|---|---|
| **Objective** | Book faster than last time |
| **Actual experience** | Greeting, coupon, search button and three past tickets. Fares show rupee savings |
| **Steps** | About 5, plus email and OTP to sign in |
| **Confusing** | "Get Ticket" looks like instant buying. The homepage still says "Create Account" |
| **Missing** | Upcoming trip, saved travellers, last search, rebooking |
| **May leave at** | OTP step, when messaging you directly is easier |
| **Recommended** | Next trip on top, then "Book this again" |
| **Business impact** | **High.** These are your existing customers |

### Journey 8: International customer

| | |
|---|---|
| **Objective** | Get a Dubai fare |
| **Actual experience** | Dubai can be chosen, then "No flights available". The page title says domestic, and a WhatsApp link for international trips sits above the form |
| **Steps** | 4 to a dead end, 2 more to scroll back and use the link |
| **Confusing** | The site seems to say no flights to Dubai exist |
| **Missing** | Return date, passport or visa notes, quote time |
| **May leave at** | "No flights" message |
| **Recommended** | On choosing an international airport, switch to a short quote form |
| **Business impact** | **High.** A lost enquiry that needs no new supplier, since you already accept these on WhatsApp |

### Journey 9: Wedding group of 12–15

| | |
|---|---|
| **Objective** | Get one quote for everyone |
| **Actual experience** | Footer "Group Bookings" is not clickable. Search stops at 9 adults. The WhatsApp menu has no group option. A contact-page FAQ says you specialise in groups |
| **Steps** | No clear path. About 5 to the general contact form |
| **Confusing** | Whether you do this at all |
| **Missing** | Payment stages, name deadlines, one contact person, benefits |
| **May leave at** | The first minute |
| **Recommended** | "Groups" in the main menu → route, dates, number of people, name, mobile → quote in WhatsApp |
| **Business impact** | **Potentially the highest per enquiry [H].** IndiGo treats 7 or more passengers as a group ([its group FAQ](https://groupbooking.goindigo.in/FAQ.htm)), so your search should suggest a group quote from 7 |

### Journey 10: Hesitant stranger spending ₹25,000–₹50,000

| | |
|---|---|
| **Objective** | Decide if this business is real |
| **Actual experience** | Good address and Terms. Then Google says "Permanently closed" |
| **Steps** | 2 or 3 checks before deciding |
| **Confusing** | "Instant confirmation" and "not a confirmed booking" on the same website |
| **Missing** | People, reviews, GST number, refund steps, payment verification |
| **May leave at** | Google Maps. This one is almost certain **[J]** |
| **What would convince them** | An open listing with recent reviews, a named person, a PNR they can check on the airline's site, and written cancellation charges |
| **Business impact** | **Critical.** Do not pay for advertising until this is fixed |

---

## I. Competitor Comparison

I opened every site below on 23 December 2026 as a visitor. I did not make bookings or test their support. "Not tested" means exactly that.

### Large platforms

| | [MakeMyTrip](https://www.makemytrip.com/flights/) | [ixigo](https://www.ixigo.com/flights) | [EaseMyTrip](https://www.easemytrip.com/) | [Cleartrip](https://www.cleartrip.com/) | [Google Flights](https://www.google.com/travel/flights) | Bhumi Holidays |
|---|---|---|---|---|---|---|
| **First impression** | Large travel company, very busy | Flight-first, many offers | Busy, offer-heavy | Simplest of the portals | Plain and fast | Clean, but feels like a template |
| **Branding** | Household name | Strong orange identity | Strong, deal-led | Clear | Google | Logo only |
| **Trip types seen** | One-way, return, multi-city | One-way, return | One-way, return, multi-city | One-way, return | Several | One-way |
| **Price tools** | Price lock, price-drop cover | Date strip, fare alerts, price lock from ₹219 | Date strip, price lock at ₹328 | Date-change offer from ₹9, conditions apply | Date grid, graph, tracking | None |
| **Fare details** | Not tested | Baggage on the card | Baggage, cancellation and date-change fees | Not tested | Duration, layover, "+1" day | Price, time, stops |
| **Discounts** | 10% offers, special fares | 12% with some bank cards | 12% new-user offer, special fares | 7% on some HDFC cards | None | Up to 5% after signup |
| **Trust signals** | Brand size | "24x7 Customer Support" | Phone numbers in header | Company history on page | Brand | Address, phone, Terms |
| **WhatsApp help** | Not seen | Not seen | Not seen | Not seen | None | **Central to booking** |
| **Registration** | Login window on arrival | Optional to search | Optional to search | Optional to search | Not needed | Optional to search |
| **Retention** | My Trips | Alerts, credit card, tracker | Refer and earn, price tracker after booking | My Trips | Price tracking | Ticket downloads |
| **After booking** | Not tested | Not tested | Not tested | Not tested | Handled by the seller | Not tested |
| **Main selling point** | Everything in one place | Flight tools | Discounts | Simplicity | Fast comparison | Should be: a person who helps |

[Skyscanner](https://www.skyscanner.co.in/) also offers nearby airports, "Explore everywhere" and price alerts.

### Smaller Gujarat agencies: your real competition

| Agency | What I saw | What it means for you |
|---|---|---|
| [Kalyan Tours](https://www.kalyantours.com/group-flight-booking/), Rajkot and Ahmedabad | A full **group flight page** covering weddings, with a quote form, WhatsApp, "since 2008", two offices, and an FAQ that mentions a service fee | **Your closest rival for groups.** They have the page you are missing |
| [Jet A Fly Holidays](https://jetafly.com/), Ahmedabad | Lively local site. Tours, tickets, train bookings, "My bookings", 15 WhatsApp links, Hindi text | Strong local personality. Quite crowded |
| [Flamingo Transworld](https://www.flamingotravels.co.in/), Ahmedabad | Tour packages with customer stories, flights and visas, plus WhatsApp | Do not compete on tours |
| [Vyom Holidays](https://yappe.in/gujarat/ahmedabad/vyom-holidays/264008), Navrangpura | 4.9 from 37 reviews on a listing page | **A neighbour with visible recent proof.** You show 4 reviews and "closed" |

**Your advantage over these agencies [V + J]:** live domestic fares on your own homepage, without an enquiry. Flamingo also has a flights section, which I did not test, so you are not unique. But live search **plus** a real person is a combination I did not see anyone explain clearly.

### What travellers complain about

| Finding | Source | What you can offer |
|---|---|---|
| 80% of surveyed airline website or app users said they often met charges revealed only at payment. The survey had over 1,24,000 responses and covered airlines, not portals | [NewsMeter on the LocalCircles survey](https://newsmeter.in/data-stories/8-in-10-flyers-hit-by-hidden-charges-on-airline-apps-websites-localcircles-survey-on-dark-patterns-759819) | One final price before payment |
| Goibibo: 1.1/5 from 797 reviews. Main themes are refunds and not reaching a person | [Trustpilot](https://www.trustpilot.com/review/goibibo.com) | A named person who follows up the refund |
| Airlines are responsible for refunds on agent bookings, within 14 working days | [Newsonair, Feb 2026](https://www.newsonair.gov.in/dgca-revises-ticket-refund-rules-for-airlines) | Explain the timeline and chase it |

Both complaint sources are self-selected, so they show what goes wrong, not how often.

**Where a small agency can win without a big budget:** honest cancellation costs, one PNR for the family, group coordination, a person on the day of travel, and airport advice. **What not to copy:** price lock, credit cards, hotels, coupons and reward coins.

---

## J. New Feature Recommendations

### Shortlist

| Feature | Customer benefit | Business benefit | Effort | Priority |
|---|---|---|---|---|
| **Group and wedding quote desk** | One quote, one contact, clear deadlines | Larger enquiries | S | **1** |
| **Flight card made for sharing** | Family decides in their own WhatsApp group | Free visits from people already travelling | S | **2** |
| **My Trips and travel-day care** | Ticket, PNR, check-in reminder and rebooking in one place | Reason to return without discounts | M | **3** |
| Fare Check: "Send us any fare" | A person explains the true cost | Starts conversations with new customers | S, no code | Test now |
| Flexible-date help | Cheapest of several days | More qualified enquiries | S by hand, L automated | Test by hand |

### Details for each shortlisted feature

| | Group quote desk | Shareable flight card | My Trips and care | Fare Check | Flexible-date help |
|---|---|---|---|---|---|
| **Problem** | Portals are awkward for 12 people | Families decide by sending screenshots | Tickets get lost in chats | Hard to compare baggage and charges | Checking dates one by one |
| **Persona** | Wedding host, office organiser | The person who books for the family | Existing customer, 45–65 | Careful first-time buyer | Student, visiting family |
| **Why use it** | One person handles everything | Clean, readable, always the right flight | Everything ready at the airport | Free second opinion | Saves time |
| **Discovery** | Main menu, 7+ prompt, Google listing | "Share" on every result | Link sent with every ticket | Under results | Beside the date box |
| **How it works** | Route, dates, people, name, mobile → quote | Tap Share → WhatsApp preview → same flight opens | Open link → trip, PNR, check-in link, contact | Send screenshot → reply with total cost, baggage, charges | Pick a range → three best days on WhatsApp |
| **Where** | Own page, homepage, WhatsApp menu | Result card, route pages | Account, WhatsApp link | Results, contact | Homepage, results |
| **Creates bookings by** | High-value enquiry | New person opens your site with a chosen flight | "Book this again" | Turning comparison into a chat | Turning browsing into a request |
| **Why share it** | Host sends it to relatives | Sharing is the feature | Shared with travellers in the group | "Ask them, they'll tell you honestly" | Low |
| **Competitors** | Kalyan has a page; ixigo and EaseMyTrip have forms | Not checked everywhere; your links already work | Common on portals | I did not see it on the pages I opened | Automated versions are common |
| **Your difference** | Named coordinator, written deadlines | Your number and an honest "price may change" note | A person behind the page | Tells them when the other price is better | Human suggestion, not a chart |
| **Daily work** | Medium to high per enquiry | Very low | Low to medium | Medium | Medium |
| **Depends on** | Airline or supplier group fares | None new | Correct PNR and travel date | Knowing fare rules | More fare searches |
| **Upkeep** | Update group rules | Very low | Reminders and wording | Saved replies | Low by hand |
| **Risk** | Slow quotes lose trust | Old fare in a shared link | Wrong date or missed reminder | Price shoppers use your time | Heavy work if popular |
| **Cheapest test** | One page and a WhatsApp form. Message past wedding customers | Send 10 customers a link instead of a screenshot | Handle 10 trips by hand | A status post to existing customers, limit 5 a day | Offer it by hand for two weeks |
| **Success looks like** | Quotes requested, quotes sent the same day, bookings | Visits from shared links, enquiries from them | Customers booking again | Checks that become bookings | Requests that become bookings |
| **Priority** | 1 | 2 | 3 | Test now | Test by hand |

### Three of each

| Goal | Features |
|---|---|
| **Attract new customers** | Group and wedding desk · Fare Check · Airport guides for Goa, Delhi and Mumbai with the lowest fare shown |
| **Increase conversion** | Baggage and cancellation line on each flight · "What happens next" and reply time · One final price |
| **Encourage repeat visits** | My Trips · Saved family travellers · Web check-in reminder on WhatsApp, with consent |
| **Differentiate** | Honest Fare Check · "Whole family on one PNR" option · Named person from quote to landing |
| **Competitors have, you should avoid** | Price lock or free-cancellation cover · Reward coins or wallet · Hotels, trains, buses and cabs |

### Ideas from your list that I rejected or delayed

| Idea | Decision | Why |
|---|---|---|
| Cheapest-date calendar, price tracking, price graph | Delay | Google and ixigo do it free. Needs many searches |
| Explore by budget, destination suggestions | Reject | Inspiration tool, far from your sale |
| Weekend and long-weekend deals | Test on WhatsApp Status only | Needs constant updating |
| Side-by-side comparison, save flights | Reject | Sharing solves the same need |
| Referral rewards | Delay | Fix service first. Then thank people in person |
| Gujarati and Hindi | **Do cheaply now** | Say "We reply in Gujarati, Hindi and English" if true. Do not translate the site yet |
| Senior travel help | Include in care | A service promise, not a feature |
| Corporate travel | Delay | Credit and invoicing need working capital |
| NRI and student travel | Delay | Good markets, but international fares need a proper quote process first |
| Vadodara or Surat airport comparison | Add to route pages only | Useful advice, not a tool |

### The three strongest overall

1. **Group and wedding quote desk.** Best fit between customer need, WhatsApp and your team.
2. **Shareable flight card.** Your result links already open the same search for anyone. Indian families already decide on WhatsApp. This puts your name in that conversation.
3. **My Trips and travel-day care.** The only one that builds repeat business without discounts.

### Scoring

1 = weak, 5 = strong. For work, supplier, cost and upkeep, **5 means light**. These are my judgments, not measurements.

| Item | Customer | Revenue | Acquisition | Conversion | Trust | Difference | Light work | Supplier-free | Low cost | Low upkeep | Confidence | Total /55 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Repair the Google listing | 4 | 4 | 5 | 4 | 5 | 2 | 5 | 5 | 5 | 5 | 5 | **49** |
| About page, people and reviews | 4 | 3 | 3 | 4 | 5 | 4 | 5 | 5 | 4 | 5 | 4 | **46** |
| Correct landing position and picks | 5 | 4 | 1 | 5 | 3 | 2 | 5 | 5 | 5 | 5 | 5 | **45** |
| Truthful booking promise and next steps | 4 | 3 | 1 | 4 | 5 | 3 | 4 | 5 | 5 | 5 | 5 | **44** |
| Group and wedding desk | 5 | 5 | 4 | 4 | 3 | 4 | 2 | 3 | 5 | 4 | 4 | **43** |
| Baggage and charges on each flight | 5 | 4 | 2 | 5 | 5 | 3 | 4 | 3 | 4 | 3 | 4 | **42** |
| Shareable flight card | 4 | 3 | 4 | 3 | 3 | 3 | 5 | 4 | 5 | 4 | 3 | **41** |
| Fare Check | 4 | 3 | 4 | 3 | 4 | 5 | 2 | 3 | 5 | 5 | 3 | **41** |
| One final price for all | 4 | 3 | 4 | 4 | 4 | 2 | 4 | 4 | 3 | 4 | 3 | **39** |
| My Trips and care | 4 | 3 | 2 | 2 | 4 | 4 | 3 | 5 | 4 | 3 | 4 | **38** |
| Automatic date calendar | 4 | 3 | 2 | 3 | 2 | 1 | 4 | 1 | 2 | 3 | 3 | **28** |

Two cautions. The group desk is not top of the total because it creates real work, yet it has the best revenue potential of the new features. The totals show ease as well as value, so use them to order work, not to choose strategy.

---

## K. Recommended Homepage

### Two directions

| Objective | A: Fare savings | B: Trusted agency with human help |
|---|---|---|
| Customers beyond your offline base | Easy to compare, easy to lose | Slower, better fit |
| Qualified enquiries | Many price checks | Fewer, more serious |
| Conversion | Only if you are cheapest | Depends on trust, which you control |
| Trusted brand | Weak | **Strong** |
| Repeat bookings | Must discount again | **Natural** |
| Less manual work | More haggling | Clearer requests |
| Different from portals | No | **Yes** |
| Profit | Under pressure | Healthier **[H]** |
| Existing customers | Feels unfamiliar | **Feels like you** |

**Final direction: B.** Keep prices visible and honest, but do not make price the reason to choose you.

### Navigation

`Flights` · `Groups & Weddings` · `International` · `Airport Guides` · `About Us` · `My Trips` · **`Call / WhatsApp`**

### Exact content, in order

Items in [brackets] need a real fact from you. **If you do not have the fact, leave the line out.**

**1. Hero**

> **Search flights. Book with a real person in Ahmedabad.**
> See live domestic fares and pick your flight. We recheck the price, explain baggage and cancellation charges, and book only after you say yes.

- Main button: **Search flights**
- Second link: **Travelling with 7 or more? Get a group quote**
- One line below: *Office in Navrangpura · Open 7 days · We reply in [Gujarati, Hindi and English]*

**2. Search form**

From · To · Date · Travellers (Adults 12+, Children 2–11, Infants under 2) · **Search flights**
Below it, small: *Flexible dates or a return trip? Ask us.*
No coupon box. An offer is applied automatically.

**3. Who you are booking with** (new)

> **A family-run travel office since [year]**
> [Name] and the team book flights for families and businesses from our Navrangpura office. You can call us, visit us, or message us before you pay.

Office photo · photo of the person who replies · GST number · Google rating linked to the live listing (after it is fixed)

**4. Popular flights from Ahmedabad**

Mumbai, Delhi, Bengaluru, Goa, Hyderabad, Pune. Each card: *Non-stop 1h 35m · from ₹X on 22 Jan · Airport tips*. Show the fare only with a date.

**5. Why book with us**

> **We tell you the cancellation cost first.** Before you pay, not after.
> **We keep families together.** Ask for one PNR for everyone, and we'll quote it.
> **We answer when plans change.** Message the same number you booked with.

**6. How booking works**

> 1. **Pick a flight.** No account needed.
> 2. **We confirm on WhatsApp.** Final price, baggage and charges.
> 3. **You approve and pay.** To the account shown on our payment page.
> 4. **You get your ticket and PNR.** Check it on the airline's website.

**7. Groups, weddings and international**

> **Twelve people, one wedding, one quote.** Tell us the route, dates and number of travellers. We'll handle the rest.

Buttons: **Get a group quote** · **Ask for an international fare**

**8. What customers say**

Three real Google reviews with name and date, linked to Google. Hide this section until you have them.

**9. Questions people ask**

- Is this fare final? · When is my ticket confirmed? · What if the fare goes up?
- How do I cancel, and what will it cost? · How do refunds work and how long do they take?
- Will my family be on one PNR? · How do I know your bank details are genuine? · What if I message after office hours?

**10. Footer**

Address with map link · phone · hours · GST number · Payment and refunds · Terms · Privacy · Groups · International · Airport guides · Complaints contact

### Wireframe

```
DESKTOP                                        MOBILE
+--------------------------------------------+ +----------------------+
| Logo  Flights Groups Intl Guides About     | | Logo        Call  ≡  |
|                      My Trips   [WhatsApp] | +----------------------+
+--------------------------------------------+ | Search flights. Book |
| Search flights. Book with a real person    | | with a real person   |
| in Ahmedabad.                              | | in Ahmedabad.        |
| One supporting line                        | | From / To            |
| [From][To][Date][Travellers][ Search ]     | | Date / Travellers    |
| 7 or more? Group quote   Flexible? Ask us  | | [ Search flights ]   |
| Navrangpura office · Open 7 days           | | 7 or more? Group     |
+--------------------------------------------+ +----------------------+
| Office photo | Who we are | Person + rating| | Photo + who we are   |
+--------------------------------------------+ +----------------------+
| Six routes with a fare, date and tips      | | Routes, swipe        |
+--------------------------------------------+ +----------------------+
| Three service promises                     | | Three promises       |
+--------------------------------------------+ +----------------------+
| How booking works: 4 steps                 | | 4 steps, stacked     |
+--------------------------------------------+ +----------------------+
| Groups & weddings      | International     | | Groups, then Intl    |
+--------------------------------------------+ +----------------------+
| Reviews | Questions | Footer               | | Reviews, Q&A, footer |
+--------------------------------------------+ +----------------------+
```

| Question | Answer |
|---|---|
| Above the fold | Headline, one line, search form, group link, office line |
| Right after search | Results from the top: cheapest, cheapest non-stop, fastest. Then the list |
| Move down | Offers, airlines, international |
| Remove | Statistics, locked coupon, software cards, final signup banner |
| Own pages | Groups, International, About, Payment and refunds, Airport guides |
| Mobile difference | Shorter headline, call button in the header, no floating button over results, half the length |

---

## L. What Should Be Removed Immediately

1. **"Permanently closed"** on Google. Not on your site, but remove it first.
2. **"Get Ticket"** for anyone who is not staff.
3. **"Cancel anytime."**
4. **"Instant confirmation"**, "confirm instantly" and "Best price".
5. **"No flights available"** as the answer for international routes.
6. **"Best Deal"** badge until it means something.
7. **Dark Mode** and **Passwordless Auth** cards.
8. **"<30s to sign up"** and the whole statistics strip.
9. **Blurred "Unlock Your Free Coupon"** section.
10. **"Create Account" and "Receive Coupon"** as steps one and two.
11. **Signup prompts shown to signed-in customers.**
12. **Billing address, PAN and GST** at signup.

## M. What Should NOT Be Built

| Idea | Why not |
|---|---|
| Mobile app | Few customers are likely to install an app for an occasional trip |
| Hotels, trains, buses, cabs | You would copy the weakest version of a large portal |
| Reward points or wallet | Accounting work and liability for a small base |
| AI trip planner or chat assistant | Your difference is a real person |
| Price lock or cancellation cover | You would carry the financial risk |
| Full online payment and instant ticketing now | Large effort, and refunds and failures need staff. Reconsider when requests outgrow WhatsApp |
| Price-drop alerts for everyone | Constant searches, and Google does it free |
| Blog with generic travel articles | Your airport guides are more useful. Improve those |
| Bigger coupons, spin-the-wheel, countdowns | Trains customers to wait for discounts |
| Full Gujarati and Hindi website | Replying in the language matters more |

---

## N. Prioritised 90-Day Roadmap

Planned for one developer with 10–15 hours a week. Owner tasks need no code. If a week slips, drop the lowest item, not the order.

### First 7 days: credibility and serious faults

| Task | Who |
|---|---|
| Recover the Google listing: mark it open, correct hours, add photos | Owner |
| Check "Get Ticket" with an ordinary customer account. Restrict it if visible | Owner and developer |
| Results open at the first flight | Developer |
| Remove "Instant confirmation", "Best price", "Cancel anytime" | Developer |
| Add a visible headline and remove the statistics and software cards | Developer |
| List your last 20 bookings: earning, discount and time spent | Owner |

**Done when:** a stranger finds you open on Google, and a search shows the cheapest flight first.

### Days 8–15: customer journey

| Task | Who |
|---|---|
| Show the separate-PNR note and "we confirm before you pay" on every flight | Developer |
| New enquiry window: price, next steps, office hours, one name and mobile | Developer |
| New WhatsApp message and button text | Developer |
| Wrong coupon no longer blocks flights | Developer |
| International airport opens a quote request | Developer |
| Write quick replies for the 8 commonest questions | Owner |

### Days 16–30: conversion

| Task | Who |
|---|---|
| Baggage on every flight. Cancellation and change charges where confirmed | Developer |
| Cheapest, cheapest non-stop and fastest picks. Time filters. "+1 day" | Developer |
| Bombay, Baroda and Cochin work. "Goa, any airport" | Developer |
| About page and "How payment works" page | Owner writes, developer adds |
| Ask 20 past customers for Google reviews | Owner |
| Decide the coupon's future from the 20-booking list | Owner |

### Days 31–60: customer acquisition tests

| Test | Continue if |
|---|---|
| **Groups & Weddings page**, plus a personal message to past customers who agreed to be contacted | You get serious quotes and can answer the same day |
| **Share button** on flights | Shared links bring new visitors who enquire |
| **Fare Check** for existing customers, by hand, limit 5 a day | Some checks turn into bookings without eating the day |
| Lowest fare and airport tips on route pages | More people move from guides to search |

### Days 61–90: differentiation and retention

| Task | Note |
|---|---|
| **My Trips**: next trip, tickets, check-in link | Build only after handling 10 trips by hand |
| Saved family travellers and "Book this again" | Speeds up repeat bookings |
| Check-in reminder on WhatsApp, with consent | By hand first |
| Thank-you amount for the second booking | Only if the margin allows |
| Review: keep, change or stop each test | One evening |

**Track five numbers from week one, in a simple sheet:** searches, WhatsApp requests, bookings, repeat bookings, and earnings per booking after your time. I have no figures today, so the first month sets your starting point.

---

## O. Final Founder-Level Verdict

**1. Would you personally book a flight through Bhumi Holidays?**
As someone who already knows you, yes. As a stranger, not today.

**2. Would you transfer ₹50,000 after discovering it through Google?**
No. Google itself says the business has closed. After the fixes in the first 30 days, I would consider it, starting with one smaller ticket.

**3. Genuine agency or developer's project?**
A developer's project with a genuine agency's address in the footer.

**4. What makes it look AI-generated?**
Blue gradient, four statistics, six icon cards, four steps, "Get Started Free", general slogans, and features like dark mode presented as reasons to buy. Above all, no people.

**5. What functionality makes no business sense?**
Asking for PAN and a billing address in order to receive a small coupon. Advertising dark mode. Letting a customer type their own PNR into a ticket, if customers have that access.

**6. What should I remove immediately?**
Section L, items 1 to 5, this week.

**7. Is the website too dependent on the 5% discount?**
Yes, completely. Remove the coupon today and almost no reason to choose you remains on the page.

**8. Would the business stay attractive without coupons?**
To existing customers, very likely, since they came before the website existed **[H]**. To strangers, only after you show people, proof and service.

**9. Is WhatsApp booking an advantage or a weakness?**
Today it looks like a weakness, a missing payment page. It becomes an advantage when you say who replies, how fast, and what they check for you.

**10. Is there a genuine reason to create an account?**
Not one that guests are told about. Ticket storage is the real reason, and it is hidden.

**11. Why choose Bhumi over MakeMyTrip or booking direct?**
For one simple ticket, often there is no strong reason, and you should accept that. For a family, group, senior traveller or uncertain plan: one person who explains the charges first and answers later.

**12. What would make offline customers use the site regularly?**
Their own tickets and next trip, already waiting when they open it. Send each ticket with the link. Do not ask them to register.

**13. What would make a stranger trust it?**
An open Google listing with fresh reviews, a named person with a photo, a GST number, clear cancellation charges, and a PNR they can check themselves.

**14. What would make customers share it?**
A clean flight link for the family group, a group quote page to send relatives, and the "which Goa airport?" guide.

**15. What would bring customers back without advertising?**
Good help on the last trip, tickets in one place, and rebooking in two taps.

**16. Which 50% would you remove?**
The coupon bar and section, statistics, airline tiles, four of the six feature cards, the final signup banner, repeated buttons, the four-step signup and the contact form.

**17. Only three new features?**
Group and wedding quote desk. Shareable flight card. My Trips with travel-day care.

**18. How would you spend ₹10,000?** (my estimates, check local prices)

| Spend | On | Why |
|---|---|---|
| ₹0 | Google listing and reviews | The most valuable fix costs nothing |
| ₹3,000 | A local photographer for the office and team | Proof you will use everywhere |
| ₹2,000 | Printed cards with a QR code to your WhatsApp and group page | For customers you already meet |
| ₹5,000 | A small Google ad test for group flight booking in Ahmedabad | **Only after** the listing, group page and quick replies are ready |

**19. If this were your family business, what would you do over three months?**
- *Month 1:* repair trust, and work out what you earn per booking.
- *Month 2:* phone 50 past customers. Ask about their next family trip and what annoyed them last time. Launch the group page.
- *Month 3:* build only what those calls proved. I would write less code and make more calls.

**20. The single most important change?**
**Stop selling a coupon and start selling the person who looks after the booking.** The first step is making Google say you are open.

---

## Final quality check

### Major findings by type of evidence

**Verified observations**
- Google listing shows "Permanently closed" at the website's address.
- Results open past the first flights after a form search, in all four searches measured.
- Coupon is 4% with a ₹1,000 minimum in the account, against "up to 5%" and ₹2,500 publicly.
- A shared signed-in link shows discounted fares without login.
- "TEST123" shows as applied, then blocks all results.
- Contact page and Terms disagree on confirmation.
- Baggage, charges and "+1 day" are missing, and the separate-PNR note is at the very bottom.
- Base fares matched ixigo and EaseMyTrip on the flights compared. Google showed less on three routes.

**Customer experience judgments**
- It feels like software, not an agency.
- The coupon lowers trust more than it helps sales.
- A stranger would not pay ₹50,000 today.
- People aged 45–65 can search but would struggle to choose.

**Business hypotheses**
- Groups and families are your most valuable enquiries.
- Current messaging attracts discount seekers.
- Visitors check fares here and book elsewhere.
- Existing customers would stay without a coupon.

**Recommendations requiring validation**
- One final price for all. Needs your margin per booking.
- Fare Check. Needs a two-week limit to see if it wastes time.
- Group desk. Needs your supplier's group terms.
- My Trips. Needs 10 trips handled by hand first.
- 48-hour cancellation eligibility. Needs your supplier's answer.

### Where I challenged my own findings

| First thought | What I decided |
|---|---|
| "Google is cheaper, so prices are bad" | Not proven. Final checkout prices may include fees I could not see |
| "Get Ticket is a security hole" | Not proven. Your demo account may be a staff account. Check it, do not panic |
| "Add a cheapest-date calendar" | Rejected for now. I was recommending it because competitors have it |
| "Remove dark mode" | Softened. It harms nobody. Only the advertising and logo are problems |
| "Remove seat-left labels" | Dropped. They may be true and useful |
| "Hide bank details" | Softened. Publishing them helps customers verify. Only the position is wrong |
| "Today's search is broken" | Uncertain. At 10:35 pm there may have been no flights left. The message is still unhelpful |
| "Build online payments" | Rejected. Too heavy now, and trust comes first |
| Fare Check: another gimmick? | Only if you hide it when the other price is better. Honesty is the whole feature |

### Limits of this audit

- One evening of testing, on a small number of routes and dates.
- I did not send a message, so your **actual reply speed and tone are untested**. They may be your best asset.
- I did not create an account. The signup steps come from the page and your Privacy Policy.
- I did not book anywhere, so competitor support and final prices are not tested. I read reviews of Goibibo but did not compare its website.
- IndiGo's group size comes from a search summary of its FAQ. Confirm it before publishing.
- I had no analytics, margins, enquiry counts or customer interviews. Nothing here claims to know them.

### Sources

- Bhumi Holidays on Google Maps: https://www.google.com/maps/search/Bhumi+Holidays+Ahmedabad
- MakeMyTrip: https://www.makemytrip.com/flights/
- ixigo: https://www.ixigo.com/flights
- EaseMyTrip: https://www.easemytrip.com/
- Cleartrip: https://www.cleartrip.com/
- Google Flights: https://www.google.com/travel/flights
- Skyscanner: https://www.skyscanner.co.in/
- Kalyan Tours, group flights: https://www.kalyantours.com/group-flight-booking/
- Jet A Fly Holidays: https://jetafly.com/
- Flamingo Transworld: https://www.flamingotravels.co.in/
- Vyom Holidays listing: https://yappe.in/gujarat/ahmedabad/vyom-holidays/264008
- Goibibo reviews: https://www.trustpilot.com/review/goibibo.com
- LocalCircles survey report: https://newsmeter.in/data-stories/8-in-10-flyers-hit-by-hidden-charges-on-airline-apps-websites-localcircles-survey-on-dark-patterns-759819
- DGCA refund rules: https://www.newsonair.gov.in/dgca-revises-ticket-refund-rules-for-airlines
- IndiGo fees: https://www.goindigo.in/information/fees-and-charges.html
- IndiGo group FAQ: https://groupbooking.goindigo.in/FAQ.htm
