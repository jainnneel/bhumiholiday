import { FLIGHT_ROUTES, ORIGIN } from '../utils/flightRoutes'
import { CITIES } from '../utils/nearestCity'

// The part of the world on the picture, in degrees. At 22° north a degree of longitude is 0.927 of a degree
// of latitude, so the picture is that much narrower than its numbers say.
const WEST = 64.5 // room for the name of Ahmedabad on a phone
const EAST = 97
const NORTH = 35.6
const SOUTH = 7
const WIDTH = (EAST - WEST) * 0.927 * 20
const HEIGHT = (NORTH - SOUTH) * 20

const place = (lat, lng) => ({ x: ((lng - WEST) / (EAST - WEST)) * WIDTH, y: ((NORTH - lat) / (NORTH - SOUTH)) * HEIGHT })
const placeOf = (code) => {
  const [, , lat, lng] = CITIES.find(([, cityCode]) => cityCode === code)
  return place(lat, lng)
}

/** Cities whose name would lie over a line or another name on the right. */
const NAME_ON_THE_LEFT = ['AMD', 'BOM', 'GOI', 'BLR']

/** A flight is drawn as an arc, a little to the left of the straight line. */
function arc(from, to) {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  return `M${from.x} ${from.y} Q${(from.x + to.x) / 2 + dy * 0.16} ${(from.y + to.y) / 2 - dx * 0.16} ${to.x} ${to.y}`
}

/**
 * The non-stop routes from Ahmedabad as a picture, on dark ground. The small dots are all cities in India with
 * flights, at their real place. There are no borders on purpose: maps of India have legal rules for those.
 *
 * For screen readers it is nothing: the list beside it says the same.
 *
 * @param {string} [active]  slug of the route to light up
 */
export default function RouteMap({ active }) {
  const home = placeOf(ORIGIN.code)
  const names = [{ city: ORIGIN.city, code: ORIGIN.code, isHome: true }, ...FLIGHT_ROUTES]
  const routes = [...FLIGHT_ROUTES].sort((a, b) => (a.slug === active) - (b.slug === active)) // the lit one on top

  return (
    <div aria-hidden="true" className="relative w-full" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 w-full h-full" fill="none">
        {CITIES.map(([city, code, lat, lng]) => {
          const { x, y } = place(lat, lng)
          return <circle key={code} cx={x} cy={y} r="2.8" opacity="0.42" className="fill-umber-on-2"><title>{city}</title></circle>
        })}
        {routes.map(({ slug, code }) => (
          <path key={slug} d={arc(home, placeOf(code))} strokeLinecap="round" strokeWidth={slug === active ? 3 : 1.5}
            className={slug === active ? 'stroke-mark' : 'stroke-umber-on-2'} />
        ))}
        {routes.map(({ slug, code }) => {
          const { x, y } = placeOf(code)
          return <circle key={slug} cx={x} cy={y} r={slug === active ? 7 : 5} className={slug === active ? 'fill-mark' : 'fill-umber-on'} />
        })}
        <circle cx={home.x} cy={home.y} r="8" className="fill-mark" />
      </svg>

      {/* Names as text beside the picture, not in it: they keep their size on a phone. */}
      {names.map(({ city, code, slug, isHome }) => {
        const { x, y } = placeOf(code)
        const onLeft = NAME_ON_THE_LEFT.includes(code)
        return (
          <span key={code} style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` }}
            className={`map-name absolute -translate-y-1/2 text-xs sm:text-sm font-semibold whitespace-nowrap ${onLeft ? '-translate-x-full pr-2.5' : 'pl-2.5'}
              ${isHome || slug === active ? 'text-mark' : 'text-umber-on'}`}>
            {city}
          </span>
        )
      })}
    </div>
  )
}
