import { airportCity, formatIsoDate, travellersText } from '../utils/flightUtils'
import { buildInternationalMessage } from '../utils/whatsappMessage'
import { waLink } from '../utils/constants'

/** Shown in place of results when an airport is outside India: the trip goes to the team on WhatsApp. */
export default function InternationalInquiry({ search }) {
  const { from, to, date, adults, children } = search

  return (
    <section className="max-w-xl mx-auto bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6 sm:p-8 text-center">
      <div className="w-16 h-16 bg-brand-50 dark:bg-brand-900/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <i className="fas fa-globe text-brand-600 dark:text-brand-400 text-2xl" />
      </div>
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
        We book international flights on WhatsApp
      </h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-5">
        This page shows live fares for flights within India. Share this trip with us and our team will reply with the options.
      </p>

      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 mb-5">
        <p className="font-bold text-gray-900 dark:text-white">{airportCity(from)} to {airportCity(to)}</p>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{formatIsoDate(date)}, {travellersText(adults, children)}</p>
      </div>

      <a href={waLink(buildInternationalMessage(search))} target="_blank" rel="noopener noreferrer"
        data-avoid-fab className="btn-whatsapp w-full justify-center py-3.5 text-base">
        <i className="fab fa-whatsapp text-xl" />Share this trip on WhatsApp
      </a>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
        WhatsApp opens with the message ready. You press Send.
      </p>
    </section>
  )
}
