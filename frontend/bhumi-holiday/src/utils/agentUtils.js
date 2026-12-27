import { rupeesText } from './enquiry'

/** Wording shared by the agent area and the admin pages about agents. */

export const SERVICE_NAMES = { FLIGHT: 'Flights', HOTEL: 'Hotels', PACKAGE: 'Packages' }

export const BOOKING_STATUS = {
  SENT:      { label: 'Waiting for us', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' },
  CONFIRMED: { label: 'Fare confirmed', cls: 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200' },
  ISSUED:    { label: 'Issued',         cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200' },
  CANCELLED: { label: 'Cancelled',      cls: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
  EXPIRED:   { label: 'Expired',        cls: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
}

const INDIA = { timeZone: 'Asia/Kolkata' }

/** "27 Dec, 3:45 pm" in India */
export const momentText = (iso) =>
  new Date(iso).toLocaleString('en-IN', { ...INDIA, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** "3:45 pm" in India */
export const clockText = (iso) => new Date(iso).toLocaleTimeString('en-IN', { ...INDIA, hour: 'numeric', minute: '2-digit' })

/** "27 Dec 2026" from "2026-12-27" */
export const dayText = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })

/** "3% off" or "₹100 off per passenger" */
export function discountText({ percentage, perPassenger, value }) {
  if (percentage) return `${Number(value)}% off`
  return `${rupeesText(value)} off ${perPassenger ? 'per passenger' : 'per booking'}`
}

/** The conditions of a coupon, as short sentences. */
export function couponTerms({ maxDiscount, minBookingValue }) {
  return [
    maxDiscount && `Saves ${rupeesText(maxDiscount)} at most`,
    minBookingValue && `For bookings of ${rupeesText(minBookingValue)} or more`,
  ].filter(Boolean)
}

/** "Used up" or "2 bookings left". Null when the coupon has no limit. */
export const usesText = (left) =>
  left === null ? null : left === 0 ? 'Used up' : `${left} ${left === 1 ? 'booking' : 'bookings'} left`

/** What the agent asks for in the chat, which depends on where the request stands. */
const REQUEST = {
  SENT:      ({ finalPrice }) => (finalPrice === null ? 'Please send me the price.' : 'Please confirm the fare.'),
  CONFIRMED: ({ finalPrice }) => `I accept the confirmed price of ${rupeesText(finalPrice)}. I will send the payment screenshot here.`,
  ISSUED:    () => 'I have a question about this booking.',
}

/** What the agent sends us on WhatsApp. Made from the saved request, which is the one that counts. */
export function buildAgentMessage(booking, agencyName) {
  return [
    `Hi Bhumi Holidays, booking request *${booking.number}* from ${agencyName}.`,
    '',
    booking.trip,
    booking.details,
    ...(booking.passengerNames.length ? ['Passengers:', ...booking.passengerNames] : []),
    ...(booking.pnr ? [`PNR: ${booking.pnr}`] : []),
    ...(booking.finalPrice === null ? [] : [
      '',
      `Normal price: ${rupeesText(booking.originalPrice)}`,
      ...(booking.discount > 0 ? [`Discount: ${rupeesText(booking.discount)} (${booking.couponCode})`] : []),
      `Agent price: ${rupeesText(booking.finalPrice)}`,
    ]),
    '',
    REQUEST[booking.status](booking),
  ].join('\n')
}
