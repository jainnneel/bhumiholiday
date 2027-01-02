import { formatIsoDate } from './flightUtils'

/** Rules and wording shared by every form that saves a lead. */

/** The words next to the tick box. Saved with the lead, so keep the two the same. */
export const CONSENT_TEXT = 'Bhumi Holidays can contact me on WhatsApp or by phone about this trip.'

/** Shown beside the Send button of the forms without a tick box, and saved with the lead. */
export const SEND_NOTICE = 'We save these details and use them only to reply to you.'

/** New for every enquiry, and the same when it is sent again, so it is saved once. */
export function newRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  // Older browsers. Only has to be different each time, not secret.
  const hex = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

/**
 * Digits with the country code first ("919876543210"), or '' when the number cannot be right.
 * Same rules as PhoneNumberParser on the server.
 */
export function phoneDigits(typed) {
  const text = String(typed ?? '').trim()
  if (!/^[+\d\s().-]*$/.test(text)) return ''
  const digits = text.replace(/\D/g, '')
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`
  if (/^91[6-9]\d{9}$/.test(digits)) return digits
  const international = digits.startsWith('00') ? digits.slice(2) : digits
  const withCountryCode = text.startsWith('+') || digits.startsWith('00')
  if (withCountryCode && !international.startsWith('91') && /^[1-9]\d{7,14}$/.test(international)) return international
  return /^91[6-9]\d{9}$/.test(international) ? international : ''
}

export const PHONE_ERROR = 'Enter a 10-digit mobile number, or + and the country code'

/** A name or place needs a letter, in any script: "Zoë" and "श्री" have one, "123" and "@@" do not. */
export const hasLetter = (text) => /\p{L}/u.test(text ?? '')

/** "Ahmedabad", " ahmedabad" and "Ahmedabad, India" are the same place. */
export function samePlace(a, b) {
  const plain = (text) => (text ?? '').split(',')[0].toLocaleLowerCase().replace(/[\s.-]/g, '')
  return plain(a) !== '' && plain(a) === plain(b)
}

export const SAME_PLACE_ERROR = 'Choose a different destination'

/** "185000" from "₹1,85,000" or "1,85,000". Null when empty, NaN when it is not an amount. */
export function rupees(typed) {
  const text = String(typed ?? '').replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '')
  if (!text) return null
  return /^\d{1,8}(\.\d{1,2})?$/.test(text) && Number(text) >= 1 ? Number(text) : NaN
}

/** "₹1,85,000" */
export const rupeesText = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`

/** "March 2027" from "2027-03", "Not sure yet" from null. */
export function monthText(value) {
  if (!value) return 'Not sure yet'
  const [year, month] = value.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

/** "12 Mar 2027 to 18 Mar 2027", with the return day left open, or "Not sure yet". For "YYYY-MM-DD" or ''. */
export function datesText(start, end) {
  if (!start) return 'Not sure yet'
  return end ? `${formatIsoDate(start)} to ${formatIsoDate(end)}` : `${formatIsoDate(start)}, no return date`
}
