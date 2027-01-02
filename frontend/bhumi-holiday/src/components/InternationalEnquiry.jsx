import { airportCity, formatIsoDate, travellersText } from '../utils/flightUtils'
import { buildInternationalMessage } from '../utils/whatsappMessage'
import { waLink } from '../utils/constants'

/** Shown in place of results when an airport is outside India: the trip goes to the team on WhatsApp. */
export default function InternationalEnquiry({ search }) {
  const { from, to, date, adults, children } = search

  return (
    <section className="panel max-w-2xl">
      <h2 className="head-2">We book international flights on WhatsApp</h2>
      <p className="text-ink-2 mt-4">
        This page shows live fares for flights within India. Share this trip with us and our team will reply with the options.
      </p>
      <p className="border-y border-line py-4 my-6">
        <span className="block text-lg font-semibold">{airportCity(from)} to {airportCity(to)}</span>
        {formatIsoDate(date)}, {travellersText(adults, children)}
      </p>
      <a href={waLink(buildInternationalMessage(search))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp w-full sm:w-auto">
        <i className="fab fa-whatsapp text-xl" />Share this trip on WhatsApp
      </a>
      <p className="help mt-3">WhatsApp opens with the message ready. You press Send.</p>
    </section>
  )
}
