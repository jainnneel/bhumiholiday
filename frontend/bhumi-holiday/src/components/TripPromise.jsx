import { useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import { BRAND } from '../utils/constants'

const WITH_QUOTE = {
  title: 'We read your quote line by line',
  points: [
    { title: "What's missing",  text: 'Meals, transfers, visa or baggage' },
    { title: 'Hotel names',     text: 'Which hotel is "3-star or similar"?' },
    { title: 'Taxes and fees',  text: 'Are they in the total, or added later?' },
    { title: 'If plans change', text: 'What does a cancellation cost?' },
    { title: 'A better price',  text: "If we can't beat it, we'll tell you honestly." },
  ],
}

const WITHOUT_QUOTE = {
  title: 'We look for the trip you want',
  points: [
    { title: 'Flights',          text: 'The options for your cities and dates' },
    { title: 'Hotels',           text: 'Their rates, and what they include' },
    { title: "What's included",  text: 'Meals, transfers, visa or baggage' },
    { title: 'Taxes and fees',   text: 'We say if they are in the total.' },
    { title: 'If plans change',  text: 'We say what a cancellation costs.' },
  ],
}

const TRAINS = { title: "Flight too costly? We'll check trains too", text: '15 years of railway booking experience' }

/**
 * Beside the trip form: what the visitor gets for it, which depends on the chosen tab, and when.
 * Both lists have the same number of lines, so that nothing below them moves when the tab changes.
 */
export default function TripPromise({ hasQuote }) {
  const { trainsEnabled } = useSiteSettings()
  const reply = useReplyTime() // the one that holds right now
  const { title, points } = hasQuote ? WITH_QUOTE : WITHOUT_QUOTE

  return (
    <div className="on-dark flex flex-col p-4 pt-6 sm:p-8">
      <div key={title} className="fade-in">
        <h3 className="font-display font-medium text-2xl sm:text-3xl">{title}</h3>
        <ul className="mt-5 space-y-3">
          {(trainsEnabled ? [...points, TRAINS] : points).map((point) => (
            <li key={point.title} className="grid grid-cols-[1.75rem_minmax(0,1fr)]">
              <i aria-hidden="true" className="fas fa-check text-mark mt-1.5" />
              <p>
                <span className="block font-semibold">{point.title}</span>
                <span className="block text-umber-on-2">{point.text}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto pt-6">
        <div className="border-t border-umber-line pt-5">
          <p className="head-3 text-mark">{reply ? `We reply ${reply.by}` : 'We reply on WhatsApp'}</p>
          <p className="text-umber-on-2 mt-1">
            {reply?.fast ? 'Our first answer. ' : 'In office hours. '}The full price may take longer. Nothing is booked until you say yes.
          </p>
          <p className="mt-2.5">Rather talk? <a href={BRAND.phoneTel} className="link tap whitespace-nowrap">Call {BRAND.phoneIntl}</a></p>
        </div>
      </div>
    </div>
  )
}
