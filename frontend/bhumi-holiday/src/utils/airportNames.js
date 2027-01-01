/**
 * Names people still type that the airport search does not understand: it finds nothing for them, or
 * airports on other continents, or the right one without its code. Each points to a search that works.
 * Checked against the live airport search on 1 January 2027.
 */
const OTHER_NAMES = {
  allahabad: 'Prayagraj',
  amdavad: 'Ahmedabad',
  banaras: 'Varanasi',
  baroda: 'Vadodara',
  benares: 'Varanasi',
  bombay: 'Mumbai',
  calicut: 'Kozhikode',
  cochin: 'Kochi',
  gauhati: 'Guwahati',
  gurgaon: 'Delhi',
  gurugram: 'Delhi',
  mangaluru: 'Mangalore',
  mopa: 'GOX',
  mysuru: 'Mysore',
  poona: 'Pune',
  puducherry: 'Pondicherry',
  simla: 'Shimla',
  thiruvananthapuram: 'Trivandrum',
  tiruchirappalli: 'Trichy',
  vizag: 'Visakhapatnam',
}

/** Shorter beginnings fit too many cities: "bar" is also Bareilly. */
const MIN_LETTERS = 4

/** What to ask the airport search for: "Mumbai" for "Bombay" or "bomb", otherwise the typed text. */
export function airportQuery(typed) {
  const text = typed.trim().toLowerCase()
  if (text.length < MIN_LETTERS) return typed.trim()
  const name = Object.keys(OTHER_NAMES).find((other) => other.startsWith(text))
  return name ? OTHER_NAMES[name] : typed.trim()
}
