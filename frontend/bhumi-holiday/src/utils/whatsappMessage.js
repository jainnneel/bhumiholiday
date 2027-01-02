import { datesText, rupeesText } from './enquiry'
import { arrivalText, formatIsoDate, stopsText, travellersText } from './flightUtils'

/**
 * Extracts flight numbers (e.g. "6E-123 → 6E-456") from the sectorKey.
 * Each segment looks like "6E-123-DEL-BOM"; falls back to 'N/A'.
 */
function getFlightNumbers(sectorKeys) {
  if (!sectorKeys || sectorKeys.length === 0) return 'N/A'

  const codes = sectorKeys[0].split('|').map((seg) => {
    const parts = seg.split('-')
    return parts.length >= 2 ? `${parts[0]}-${parts[1]}` : null
  }).filter(Boolean)

  return codes.length ? codes.join(' → ') : 'N/A'
}

const travellersOf = (flight) => travellersText(Number(flight.adult) || 0, Number(flight.child) || 0)

/**
 * The WhatsApp message about a flight. PAN, GST number and address stay out of the chat: staff
 * read them in the admin area when an invoice is needed. The passengers' names are asked for in the
 * chat, once the fare is confirmed.
 *
 * @param {object} flight  normalised flight
 */
export function buildWhatsAppMessage({ flight, name, mobile, coupon }) {
  const now = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  })

  return `
FLIGHT DETAILS
--------------------------------------
Airline: ${flight.flightName}
Flight No: ${getFlightNumbers(flight.sectorKey)}
Route: ${flight.fromc} → ${flight.toc}
Date: ${flight.formattedDate}
Departure: ${flight.fromTime}  |  Arrival: ${arrivalText(flight)}
Duration: ${flight.duration}, ${stopsText(flight.stops)}
Travellers: ${travellersOf(flight)}

PRICING
--------------------------------------
Normal price per person: ${rupeesText(flight.perPerson)}
Price per person: ${rupeesText(flight.dicPerPerson)}
Total price: ${rupeesText(flight.dicPrice)}
Coupon code: ${coupon?.trim() ? coupon.trim().toUpperCase() : 'None'}

CONTACT DETAILS
--------------------------------------
Name: ${name}
Mobile: ${mobile}

Note: Fares seen on ${now}. Please confirm availability.`
}

/** The chosen flight and its price, for the saved lead. No billing details. */
export function buildFlightDetails({ flight, coupon }) {
  return [
    `Flight: ${flight.airlineInfo}`,
    `Route: ${flight.fromc} to ${flight.toc}`,
    `Date: ${flight.formattedDate}, ${flight.fromTime} to ${arrivalText(flight)} (${flight.duration}, ${stopsText(flight.stops).toLowerCase()})`,
    `Travellers: ${travellersOf(flight)}`,
    `Fare shown: ${rupeesText(flight.dicPerPerson)} per person, ${rupeesText(flight.dicPrice)} in total`,
    ...(coupon?.trim() ? [`Coupon: ${coupon.trim().toUpperCase()}`] : []),
  ].join('\n')
}

/** Asks for a quote on a trip the live search does not cover. */
export function buildInternationalMessage({ from, to, date, adults, children }) {
  return `Hi Bhumi Holidays, please share *international flight* options for this trip:

From: ${from}
To: ${to}
Date: ${formatIsoDate(date)}
Travellers: ${travellersText(adults, children)}`
}

/** Asks the team to find a flight that the live search did not show. */
export function buildTripMessage({ number, from, to, date, adults, children, name, mobile }) {
  return [
    enquiryIntro(number),
    'Please find a flight for this trip:',
    '',
    `From: ${from}`,
    `To: ${to}`,
    `Date: ${formatIsoDate(date)}`,
    `Travellers: ${travellersText(adults, children)}`,
    `Name: ${name}`,
    `Mobile: ${mobile}`,
  ].join('\n')
}

/** Asks for one quote for a whole group. returnDate and notes may be empty. */
export function buildGroupMessage({ number, occasion, from, to, departDate, returnDate, travellers, name, mobile, notes }) {
  return [
    enquiryIntro(number),
    'Please send a *group flight quote*:',
    '',
    `Occasion: ${occasion}`,
    `From: ${from}`,
    `To: ${to}`,
    `Departure: ${formatIsoDate(departDate)}`,
    `Return: ${returnDate ? formatIsoDate(returnDate) : 'One way'}`,
    `Travellers: ${travellers}`,
    `Name: ${name}`,
    `Mobile: ${mobile}`,
    ...(notes ? [`Notes: ${notes}`] : []),
  ].join('\n')
}

/** Everything the contact form asks. */
export function buildContactMessage({ number, name, email, phone, subject, message }) {
  return [
    enquiryIntro(number),
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Subject: ${subject || 'General'}`,
    '',
    message,
  ].join('\n')
}

/** First line of a message about a saved enquiry. Without a number when saving failed. */
export const enquiryIntro = (number) =>
  number ? `Hi Bhumi Holidays, my enquiry number is *${number}*.` : 'Hi Bhumi Holidays, I have a travel enquiry.'

/** Short summary of the enquiry form. The full details are in the saved lead. */
export function buildEnquiryMessage({ number, hasQuote, from, to, startDate, endDate, quotedPrice, travellers, budget, checkTrains, name }) {
  return [
    enquiryIntro(number),
    '',
    `Trip: ${from} to ${to}`,
    `Dates: ${datesText(startDate, endDate)}`,
    ...(quotedPrice ? [`Quoted price: ${rupeesText(quotedPrice)}`] : []),
    ...(travellers ? [`Travellers: ${travellers}`] : []),
    ...(budget ? [`Budget: ${rupeesText(budget)}`] : []),
    ...(checkTrains ? ['Please check trains too.'] : []),
    `Name: ${name}`,
    ...(hasQuote ? ['', 'I already have a quote. I will attach it in this chat.'] : []),
  ].join('\n')
}
