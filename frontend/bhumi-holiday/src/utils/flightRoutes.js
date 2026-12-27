/**
 * Routes that get their own page at /flights/<slug>.
 *
 * `nonStops` is what our own flight search returned for SAMPLE_TRAVEL_DAY. It is a
 * sample, not a timetable: the page says so and points at the live search. When you
 * refresh it, update both dates below as well. `returnNonStops` (optional) is the
 * same for the way back.
 *
 * Adding a route: add an entry here and its URL to public/sitemap.xml (the build
 * stops if the two do not match). `airport` is the label the airport search shows,
 * with the name correctAirport() gives it. The flight API reads its city and code.
 */
export const SAMPLE_CHECKED_ON = '23 December 2026'
export const SAMPLE_TRAVEL_DAY = 'Wednesday 20 January 2027'

export const ORIGIN = {
  city:    'Ahmedabad',
  code:    'AMD',
  airport: 'Ahmedabad, IN - Sardar Vallabhbhai Patel International Airport (AMD)',
}

export const FLIGHT_ROUTES = [
  {
    slug: 'ahmedabad-to-mumbai',
    city: 'Mumbai',
    code: 'BOM',
    airport: 'Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)',
    distanceKm: 440,
    flightTime: '1 hr 15 min to 1 hr 50 min',
    description: 'Compare live Ahmedabad to Mumbai fares on IndiGo, Air India and Akasa Air. See non-stop timings and whether to land at Mumbai or Navi Mumbai airport.',
    intro: 'Mumbai has more non-stop flights from Ahmedabad than any other city on this site. They start just after midnight and run until almost 22:00, so you can pick nearly any time of day.',
    nonStops: [
      { airline: 'IndiGo',    to: 'BOM', times: ['00:50', '07:05', '09:10', '11:10', '17:40', '19:35', '21:15', '21:55'] },
      { airline: 'Air India', to: 'BOM', times: ['07:00', '08:30', '11:25', '17:30', '21:00'] },
      { airline: 'Akasa Air', to: 'BOM', times: ['05:30', '18:55', '20:05'] },
      { airline: 'IndiGo',    to: 'NMI', times: ['08:45', '09:45', '15:50', '21:25'] },
    ],
    details: [
      {
        icon: 'fa-map-marked-alt',
        title: 'Two airports: check the code',
        text: 'Most flights land at Mumbai airport (BOM), beside Andheri and Santacruz. IndiGo also flies to the new Navi Mumbai airport (NMI) at Ulwe. BOM is closer to the western suburbs, BKC and south Mumbai. NMI suits Navi Mumbai and Panvel. A Mumbai search here shows both, so read the airport code before you choose.',
      },
      {
        icon: 'fa-subway',
        title: 'Getting into the city',
        text: 'Mumbai Metro Line 3 (Aqua Line) stops at both terminals of Mumbai airport. Terminal 1 and Terminal 2 are separate buildings, so tell your driver which one is on your ticket.',
      },
      {
        icon: 'fa-lightbulb',
        title: 'Good to know',
        text: 'There is a quiet stretch between about 11:30 and 17:30, when the only non-stop we found went to Navi Mumbai. For an afternoon arrival in Mumbai, take the 11:10 or the 11:25.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-delhi',
    city: 'Delhi',
    code: 'DEL',
    airport: 'New Delhi, IN - Indira Gandhi Airport (DEL)',
    distanceKm: 760,
    flightTime: '1 hr 35 min to 1 hr 50 min',
    description: 'Compare live Ahmedabad to Delhi fares on IndiGo, Air India and Air India Express. See non-stop timings, which Delhi terminal to use and winter fog advice.',
    intro: 'IndiGo and Air India share the Delhi route almost equally, so it is worth comparing both. Flights bunch up in the early morning and in the evening, which suits a working day in Delhi.',
    nonStops: [
      { airline: 'IndiGo',            to: 'DEL', times: ['00:20', '05:10', '07:40', '10:00', '17:10', '19:30', '22:30'] },
      { airline: 'Air India',         to: 'DEL', times: ['06:15', '07:15', '08:20', '17:15', '18:50', '20:20', '22:20'] },
      { airline: 'Air India Express', to: 'DEL', times: ['06:05'] },
    ],
    details: [
      {
        icon: 'fa-building',
        title: 'Three terminals: check your ticket',
        text: 'Terminal 1 at Delhi airport is a separate building, several kilometres from Terminals 2 and 3. Airlines have moved between the terminals more than once since 2025, so go by the terminal on your ticket and not by an old booking.',
      },
      {
        icon: 'fa-subway',
        title: 'Getting into the city',
        text: 'The Airport Express metro runs from Terminals 2 and 3 to New Delhi railway station. Terminal 1 has its own metro station on the Magenta Line.',
      },
      {
        icon: 'fa-smog',
        title: 'Winter fog',
        text: 'Fog often delays early flights at Delhi in December and January. If you have a connection or a fixed appointment, leave a wide gap or travel the evening before. On the day we checked, no non-stop left between 10:00 and 17:10.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-bengaluru',
    city: 'Bengaluru',
    code: 'BLR',
    airport: 'Bengaluru, IN - Kempegowda International Airport (BLR)',
    distanceKm: 1220,
    flightTime: '2 hr 10 min to 2 hr 30 min',
    description: 'Compare live Ahmedabad to Bengaluru fares on IndiGo, Akasa Air and Air India Express. See non-stop timings, terminals and the road time into the city.',
    intro: 'Three airlines fly non-stop from Ahmedabad to Bengaluru. The flight takes a little over two hours, but Bengaluru airport is far from the city, so plan the road journey along with the fare.',
    nonStops: [
      { airline: 'IndiGo',            to: 'BLR', times: ['08:50', '11:15', '16:05', '19:45', '20:45', '21:55'] },
      { airline: 'Akasa Air',         to: 'BLR', times: ['05:05', '19:05'] },
      { airline: 'Air India Express', to: 'BLR', times: ['05:30', '11:40'] },
    ],
    details: [
      {
        icon: 'fa-road',
        title: 'Allow time for the road',
        text: 'Kempegowda airport is about 35 to 40 km north of central Bengaluru. The drive usually takes 60 to 90 minutes, and longer at office hours. BMTC Vayu Vajra airport buses run to many parts of the city.',
      },
      {
        icon: 'fa-building',
        title: 'Terminal 1 or Terminal 2',
        text: 'IndiGo and Akasa Air use Terminal 1. Air India Express uses Terminal 2. The two are close together and linked by a free shuttle, but check your ticket before you fly back.',
      },
      {
        icon: 'fa-lightbulb',
        title: 'Good to know',
        text: 'The 05:05 and 05:30 departures land before 08:00, early enough for a full working day. The last flight, at 21:55, lands after midnight.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-goa',
    city: 'Goa',
    code: 'GOI',
    airport: 'Goa, IN - Dabolim Airport (GOI)',
    distanceKm: 860,
    flightTime: '1 hr 40 min',
    description: 'Compare live Ahmedabad to Goa fares. See the non-stop timings, and whether Dabolim or Mopa airport is closer to your beach in North or South Goa.',
    intro: 'We found only two non-stop flights to Goa on the day we checked, and Goa has two airports that are an hour or more apart by road. Choosing the right airport can save you more time than choosing the fastest flight.',
    nonStops: [
      { airline: 'IndiGo', to: 'GOI', times: ['04:00', '19:00'] },
    ],
    details: [
      {
        icon: 'fa-umbrella-beach',
        title: 'Dabolim or Mopa',
        text: 'Dabolim (GOI) is in South Goa: roughly 25 km from Margao, 30 km from Panaji and 40 to 45 km from Calangute. Mopa (GOX) is in the far north: roughly 35 km from Panaji and 40 km from Calangute. For Colva or Palolem choose Dabolim. For Morjim, Arambol or Anjuna choose Mopa.',
      },
      {
        icon: 'fa-exchange-alt',
        title: 'If the non-stops do not suit',
        text: 'Both non-stops we found landed at Dabolim. Most one-stop options change at Mumbai, Delhi or Hyderabad. Check the length of the stop as well as the fare.',
      },
      {
        icon: 'fa-calendar-check',
        title: 'Book early for holidays',
        text: 'With so few direct flights, seats go quickly around Diwali, Christmas, New Year and long weekends. If you are travelling as a group, message us on WhatsApp with your dates for a group quote.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-hyderabad',
    city: 'Hyderabad',
    code: 'HYD',
    airport: 'Hyderabad, IN - Rajiv Gandhi International (HYD)',
    distanceKm: 890,
    flightTime: '1 hr 40 min to 1 hr 55 min',
    description: 'Compare live Ahmedabad to Hyderabad fares. See IndiGo non-stop timings, how to reach the city from Shamshabad airport and what to do if flights are full.',
    intro: 'IndiGo ran every non-stop we found from Ahmedabad to Hyderabad, and most of them leave before noon. If you need an evening flight, there is less choice, so book that one first.',
    nonStops: [
      { airline: 'IndiGo', to: 'HYD', times: ['06:10', '08:40', '10:25', '11:30', '16:40', '19:45'] },
    ],
    details: [
      {
        icon: 'fa-bus',
        title: 'Getting into the city',
        text: 'Rajiv Gandhi airport is at Shamshabad, about 25 to 30 km south of central Hyderabad. Pushpak airport buses run to Secunderabad and other parts of the city. Allow about an hour to reach HITEC City or Gachibowli.',
      },
      {
        icon: 'fa-exchange-alt',
        title: 'If the non-stops are full',
        text: 'Most one-stop options change at Mumbai, with some through Delhi, Bengaluru and Pune. They take much longer, so compare the total journey time and not only the fare.',
      },
      {
        icon: 'fa-lightbulb',
        title: 'Good to know',
        text: 'The 06:10 flight lands at about 08:00. That leaves time to reach most offices in the city by mid-morning.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-pune',
    city: 'Pune',
    code: 'PNQ',
    airport: 'Pune, IN - Lohegaon (PNQ)',
    distanceKm: 520,
    flightTime: '1 hr 10 min to 1 hr 30 min',
    description: 'Compare live Ahmedabad to Pune fares on IndiGo and Akasa Air. See non-stop timings, why mornings are difficult and how far the airport is from the city.',
    intro: 'Ahmedabad to Pune is one of the shortest flights from the city, at not much over an hour. The catch is the timing: on the day we checked, the first non-stop left at 11:20.',
    nonStops: [
      { airline: 'IndiGo',    to: 'PNQ', times: ['11:20', '17:30', '20:50', '23:15'] },
      { airline: 'Akasa Air', to: 'PNQ', times: ['11:45', '15:55'] },
    ],
    details: [
      {
        icon: 'fa-moon',
        title: 'Need to be there in the morning?',
        text: 'We found no non-stop before 11:20. For a morning meeting in Pune, travel the evening before. The 20:50 and 23:15 flights make that possible after a full day in Ahmedabad.',
      },
      {
        icon: 'fa-taxi',
        title: 'Getting into the city',
        text: 'Pune airport is at Lohegaon, about 8 to 10 km from Pune Junction railway station. The metro does not reach the airport. The nearest station is Ramwadi, a short cab ride away.',
      },
      {
        icon: 'fa-exchange-alt',
        title: 'Skip the one-stop flights',
        text: 'Most one-stop options go through Delhi, which is the wrong direction and turns a one-hour trip into most of a day. If the non-stops do not suit you, ask us on WhatsApp before you book one.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-kolkata',
    city: 'Kolkata',
    code: 'CCU',
    airport: 'Kolkata, IN - Netaji Subhas Chandra Bose Airport (CCU)',
    distanceKm: 1620,
    flightTime: '2 hr 15 min to 2 hr 30 min',
    description: 'Compare live Ahmedabad to Kolkata fares on IndiGo and Akasa Air. See non-stop timings, one-stop options and the metro link from Kolkata airport.',
    intro: 'Kolkata is the longest of the routes on this site, and a non-stop saves you several hours over changing planes. There were three on the day we checked: two early in the morning and one in the evening.',
    nonStops: [
      { airline: 'IndiGo',    to: 'CCU', times: ['06:30', '18:30'] },
      { airline: 'Akasa Air', to: 'CCU', times: ['04:45'] },
    ],
    returnNonStops: [
      { airline: 'IndiGo',    to: 'AMD', times: ['15:05', '21:30'] },
      { airline: 'Akasa Air', to: 'AMD', times: ['07:55'] },
    ],
    details: [
      {
        icon: 'fa-subway',
        title: 'Metro from the airport',
        text: 'Kolkata airport has its own metro station, Jai Hind, on the Yellow Line. Take it to Noapara and change to the Blue Line for central Kolkata. For Howrah station, change again at Esplanade to the Green Line. If you land on the evening flight, check the time of the last train first.',
      },
      {
        icon: 'fa-exchange-alt',
        title: 'One-stop options',
        text: 'Most connecting flights change at Delhi, and some at Mumbai. They are useful in the middle of the day, when we found no non-stop. The quickest midday one took 5 hr 25 min: Air India at 11:25 through Mumbai. Many others take more than 10 hours, so compare the total time as well as the fare.',
      },
      {
        icon: 'fa-calendar-day',
        title: 'There and back in a day',
        text: 'It can be done. IndiGo\'s 06:30 lands at 08:55, and its last flight back leaves at 21:30. That gives you about 12 hours in Kolkata. You are home just after midnight.',
      },
      {
        icon: 'fa-wind',
        title: 'The flight home is longer',
        text: 'Allow about 3 hours to come back, against 2 hr 15 min to 2 hr 30 min going. The plane usually flies into the wind on the way to Ahmedabad.',
      },
      {
        icon: 'fa-smog',
        title: 'Winter fog',
        text: 'Thick fog can delay early flights at Kolkata in December and January. If you have a fixed appointment, fly the evening before or leave a few hours spare.',
      },
    ],
  },
  {
    slug: 'ahmedabad-to-chennai',
    city: 'Chennai',
    code: 'MAA',
    airport: 'Chennai, IN - Chennai Airport (MAA)',
    distanceKm: 1370,
    flightTime: '2 hr 25 min',
    description: 'Compare live Ahmedabad to Chennai fares. See the IndiGo non-stop timings, the best one-stop cities and the metro from Chennai airport to the city.',
    intro: 'Only two non-stop flights to Chennai showed up on the day we checked: one in the morning and one just before midnight. If neither suits you, a one-stop flight through Mumbai or Bengaluru is the usual answer.',
    nonStops: [
      { airline: 'IndiGo', to: 'MAA', times: ['09:00', '23:50'] },
    ],
    returnNonStops: [
      { airline: 'IndiGo', to: 'AMD', times: ['05:55', '20:45'] },
    ],
    details: [
      {
        icon: 'fa-subway',
        title: 'Metro from the airport',
        text: 'Chennai Metro starts at the airport. The Blue Line goes to Chennai Central, where you can change for Egmore and Anna Nagar. Tirusulam suburban railway station is also close to the airport, with trains towards Tambaram and Chennai Beach.',
      },
      {
        icon: 'fa-exchange-alt',
        title: 'Where to change planes',
        text: 'Mumbai has the most connections to Chennai, followed by Bengaluru and Hyderabad. The quickest we found took 4 hr 15 min, on IndiGo at 16:05 through Bengaluru. A stop of about two hours is comfortable. Much shorter ones are risky if the first flight is late.',
      },
      {
        icon: 'fa-moon',
        title: 'The late flight',
        text: 'The 23:50 departure lands at about 02:15, when the metro is closed. Book a cab or a hotel near the airport in advance.',
      },
      {
        icon: 'fa-calendar-day',
        title: 'There and back in a day',
        text: 'Take the 09:00 and you land at 11:25. The last non-stop back leaves at 20:45 and reaches Ahmedabad at 23:10. That leaves about nine hours between flights, enough for a meeting but not for much sightseeing.',
      },
      {
        icon: 'fa-building',
        title: 'Two domestic terminals',
        text: 'Domestic flights at Chennai use Terminal 1 or Terminal 4. For the flight home, read the terminal on your ticket before you set off.',
      },
      {
        icon: 'fa-cloud-showers-heavy',
        title: 'Rain comes late in the year',
        text: 'Chennai gets most of its rain from October to December, after the monsoon has left Ahmedabad. Carry an umbrella then, and expect some delays on very wet days.',
      },
    ],
  },
]

export const routePath = (route) => `/flights/${route.slug}`

/** "Ahmedabad to Mumbai flights": the page heading and the text of links to it. */
export const routeName = (route) => `${ORIGIN.city} to ${route.city} flights`
