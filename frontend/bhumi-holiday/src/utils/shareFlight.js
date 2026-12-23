import toast from 'react-hot-toast'
import { airportCity } from './flightUtils'

/**
 * Link that opens the same search. The coupon is left out on purpose: it is personal,
 * and the person who opens the link should not use it up or see it.
 */
function searchLink({ from, to, date, adults, children }) {
  const q = new URLSearchParams({ from, to, date, adults: String(adults), children: String(children) })
  return `${window.location.origin}/search?${q}`
}

function flightText(flight) {
  const stops = flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`
  return [
    flight.airlineInfo,
    `${airportCity(flight.from)} to ${airportCity(flight.to)} (${flight.fromc} → ${flight.toc})`,
    `${flight.formattedDate}, ${flight.fromTime} – ${flight.toTime}, ${stops}`,
    // The fare before the coupon: it is the one the link shows.
    `₹${Number(flight.perPerson).toLocaleString('en-IN')} per person when shared. Fares can change.`,
  ].join('\n')
}

/** Phones open their own share sheet. Computers copy the text, ready to paste into a chat. */
export async function shareFlight(flight, search) {
  const text = flightText(flight)
  const url  = searchLink(search)

  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: 'Flight from Bhumi Holidays', text, url })
      return
    } catch (err) {
      if (err?.name === 'AbortError') return // closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`)
    toast.success('Flight copied. Paste it into any chat.')
  } catch {
    toast.error('Could not copy the flight. Please try again.')
  }
}
