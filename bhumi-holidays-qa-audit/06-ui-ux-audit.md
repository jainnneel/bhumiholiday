# UI and UX audit

Confirmed defects have a bug number. "Improvement" and "Preference" items are not defects.

## All pages

- **Defect:** the logo cannot be read in the footer and in dark mode (BUG-034). [Screenshot](screenshots/evidence/footer-dead-items-and-logo.png)
- **Defect:** three footer services are not links (BUG-023).
- **Defect:** grey labels are too light and as small as 10 px (BUG-010).
- **Defect:** mixed wording, capital letters and date formats (BUG-039, 040, 041).
- **Improvement:** the footer has over 25 links on every page. Shorten it on phones, where it fills several screens.
- **Preference:** "Made with ♥ in India" and the two unexplained icons next to it add nothing for customers.

## Home

![Services](screenshots/evidence/home-cards-without-link.png)

- **Good:** the headline, the reply time and the two-step form explain the offer quickly.
- **Defect:** International flights and Hotels have no action (BUG-024).
- **Improvement:** the page has two different forms (enquiry and flight search). Add a line that says which one to use.
- **Improvement:** there are no customer reviews, photos or licence details near the form.

## Quote form

- **Good:** clear errors under each field, focus on the first error, data kept after Change.
- **Defect:** same city accepted (BUG-009), digits accepted as a name (BUG-020).
- **Improvement:** "Travel month" is enough for a first contact, but staff will need dates. Ask for them on the confirmation page as an optional step.

## Flight search and results

![Bar and total](screenshots/evidence/pax-bar-ignores-children.png)

- **Defect:** children are hidden in the bar (BUG-002), the badge covers the date (BUG-033), results are lost on refresh (BUG-015).
- **Defect on phones:** the chat button covers Inquiry (BUG-013), and the sticky bar is too tall (BUG-014). [Screenshot](screenshots/evidence/mobile-whatsapp-covers-inquiry.png)
- **Improvement:** "Sorted by price" looks like a button but is only text. Offer sorting by departure and duration.
- **Improvement:** up to 143 results are shown in one list. Put non-stop flights first or add "Show more".
- **Improvement:** the inquiry dialog shows no fare, total or coupon, and does not fill in the name of a signed-in customer.
- **Improvement:** no baggage, refund or cabin information on the cards.

## Contact

![Contact](screenshots/evidence/contact-phone-formats-and-gap.png)

- **Good:** exact reply time, copy buttons and strong payment safety advice.
- **Defect:** two phone formats (BUG-038), empty area (BUG-042), errors not linked to fields (BUG-011), hidden heading (BUG-035).

## Group bookings

- **Good:** useful tips and sensible questions.
- **Defect:** the return calendar opens on a month with no selectable day (BUG-019). [Screenshot](screenshots/forms/group-same-day-return.png)
- **Defect:** focus stays on the button after errors (BUG-032).

## Route, About, How payment works, legal pages

- **Good:** specific, plain and helpful text. Timetables and text agree on all 8 route pages.
- **Improvement:** timetables come from one search on 23 December 2026. Plan regular updates, or remove them when they are old.

## Login and signup

- **Good:** clear steps, 60 second timer, letters are ignored in the code boxes.
- **Defect:** sending a code takes 4 to 5 seconds (BUG-030), boxes have no names or auto-fill (BUG-011), and the limit message disappears (BUG-048).

## Traveller pages

![Coupon page](screenshots/traveller/coupon-success.png)

- **Defect:** email cut, greeting out of line, ticket cut-outs inside the card, confetti over text (BUG-044).
- **Defect:** guest links in the footer (BUG-043), removed coupon returns (BUG-016).
- **Improvement:** the profile cannot be edited. Add a link, or a line that explains how to change it.

## Agent pages

- **Good:** simple menu, clear price breakdown, good layout on phones.
- **Defect:** no review step (BUG-005), no ticket after issue (BUG-006), conflicting coupon state (BUG-017), same tab titles (BUG-049).

## Admin pages

- **Good:** clean, consistent and without accessibility findings. Actions explain their effect before you confirm.
- **Defect:** same-name agencies (BUG-007), lost notes (BUG-025), no "Saved" message on leads (BUG-046).
- **Improvement:** the Agent bookings search only takes AGT numbers. Agency name would help.
- **Improvement:** the menu takes four rows on a phone.
