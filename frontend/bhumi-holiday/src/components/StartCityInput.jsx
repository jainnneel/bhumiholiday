import AirportInput from './AirportInput'
import useHydrated from '../utils/useHydrated'
import useMyCity from '../utils/useMyCity'

/** What to say below the field while and after we look for the visitor's city. */
const LOCATION_TEXT = {
  finding: 'Finding your city',
  refused: 'Your browser did not share your location. Please type the city.',
  unknown: 'We could not find a city in India near you. Please type it.',
}

/**
 * Where a trip starts: a city with airport suggestions, and "Use my location" beside its label.
 *
 * @param {boolean} untouched  the field still shows what the form started with. Only then is it filled in
 *   without a tap, for someone who has allowed the location before. Typed text is never replaced
 * @param {boolean} [plain]    see AirportInput
 */
export default function StartCityInput({ id, label, value, untouched, onChange, error, plain }) {
  const hydrated = useHydrated() // the button does nothing in the static HTML
  const city = useMyCity((airport, asked) => { if (asked || untouched) onChange(airport) })

  return (
    <AirportInput id={id} field="from" label={label} freeText plain={plain} value={value} error={error} onChange={onChange}
      placeholder="City" help={LOCATION_TEXT[city.state]}
      action={hydrated && (
        <button type="button" onClick={city.find} disabled={city.state === 'finding'} className="link text-sm whitespace-nowrap min-h-[44px] -mt-[11px]">
          Use my location
        </button>
      )} />
  )
}
