# Design system

How the Bhumi Holidays website looks and behaves, and where each part is in the code.

**Idea:** the site is a travel quote that is being read by someone on your side. A quote, a marked phrase and a short note beside it say what the business does. Everything else stays quiet.

**Three kinds of pages, one system**

| Pages | They should feel | So they have |
|---|---|---|
| Public and traveller | Welcoming, calm | Large headings, one thing at a time, the phone number in view |
| Agent area | Fast | Search first, prices in rows, requests in a table with a side panel |
| Admin area | Efficient | Dense tables, the next step as the filled button, counts on the tabs |

## 1. Rules

1. Colours, fonts, corners and shadows come from `src/tokens.css`. No other file names one.
2. One filled button for each view. It is the next step.
3. Green means done, amber means waiting, red means wrong. The word always says it too.
4. Prices are in the text colour. Green is only for what was saved.
5. Marigold marks what deserves a question: a phrase in a quote, the lowest fare, a count that waits.
6. WhatsApp green is only for links that open WhatsApp.
7. Lines separate things. Panels are for forms and the open record. No panel inside a panel.
8. Nothing is smaller than 14 px. Text is 17 px.
9. Nothing moves except what shows that something loads (placeholders, the plane of the flight search), and new content that fades in where a click has replaced the old. Both stop for people who asked their device for less motion.
10. A click changes something that people can see at once, near the click. What it does not change stays exactly where it is: two versions of one place have the same height.
11. Write plain sentences. No capitals for labels, no dots or dashes between facts, no arrows after links.

## 2. Colours

Use the class. `tailwind.config.js` replaces Tailwind's own colours, so `bg-blue-500` does nothing.

| Class | Light | Dark | For |
|---|---|---|---|
| `bg-paper` | `#fdfbfb` | `#1b1210` | The page |
| `bg-paper-2` | `#f3ecea` | `#281c19` | Panels, the footer, hover |
| `bg-paper-3` | `#e8dcd7` | `#382824` | The chosen row or option |
| `text-ink` | `#2b1a17` | `#f4eae6` | Text |
| `text-ink-2` | `#644c45` | `#cbb7af` | Second line, help |
| `border-line` | `#dccfca` | `#4b3832` | Lines between things |
| `border-field` | `#8a736c` | `#9a8178` | Edges of fields and buttons (3:1) |
| `text-link` | `#7d4a31` | `#e6b499` | Links |
| `bg-umber`, `text-umber-on`, `text-umber-on-2` | `#3c2420` | `#2f1c18` | Title bands, the payment rule, the trip card, the side of the trip form. Use the class `on-dark` |
| `border-umber-line` | `#6d4f47` | `#59413a` | Lines on that dark ground |
| `bg-action`, `text-action-on` | `#3c2420` | `#f0c75a` | The main button |
| `bg-mark`, `text-mark-on` | `#f6c945` | `#f0c75a` | Marked text. Use the class `marked` |
| `text-done`, `bg-done-bg` | `#1f6b42` | `#86d0a6` | Done, saved |
| `text-wait`, `bg-wait-bg` | `#7a4f00` | `#f0c75a` | Waiting, please check |
| `text-error`, `bg-error-bg` | `#a3241c` | `#f4a79e` | Wrong, delete |
| `bg-whatsapp` | `#0f7a41` | `#128049` | Links to WhatsApp |

The browns come from the sails of the logo. Every pair of text and ground is at least 4.5:1 in both themes, and field edges and focus rings are at least 3:1. Check a new pair before you use it.

**Dark mode** changes the tokens under `.dark`. Components need no `dark:` classes. The switch is in the footer, and in the top bar of the work areas.

## 3. Type

| Class | Font | Size | For |
|---|---|---|---|
| `head-hero` | Rasa 500 | 44 to 92 px | Homepage title |
| `head-page` | Rasa 500 | 36 to 60 px | Page title |
| `head-2` | Rasa 500 | 32 to 52 px | Section |
| `head-3` | Rasa 500 | 26 px | Part of a section, dialog title |
| `head-app` | Rasa 500 | 34 px | Title in My trips, agent and admin area |
| `text-lg` to `text-5xl` | Mukta Vaani 600 | 19 to 60 px | Prices, times, booking codes |
| (none) | Mukta Vaani 400 | 17 px | Text |
| `text-sm` | Mukta Vaani 400 or 600 | 15 px | Labels, help, tables |
| `text-xs` | Mukta Vaani 400 | 14 px | The office status in the header |

- Two weights of Mukta Vaani are loaded: 400 and 600. `font-bold` does not exist.
- Both fonts also have Gujarati letters, for a later Gujarati version.
- Numbers have equal widths, so that prices line up. In headings they are as high as the capitals.
- Two fields, two answers or two progress bars side by side always have the same gap (`gap-4`), so that their edges line up down the page.
- Mukta Vaani pulls the next word too close to a comma. `index.css` turns that off for text and leaves it on for headings.

## 4. Space, corners, widths

| What | Value |
|---|---|
| Page width | `wrap`: at most 1280 px, with 16, 24 or 32 px at the sides |
| Between sections | `band`: 64 px on phones, 112 px on wide screens. With `band-target` a link to the section stops close to its heading |
| Corners | 3 px everywhere (`rounded`). `rounded-full` only for the WhatsApp button |
| Shadow | `shadow-pop`, only for things that lie over the page |
| Touch | Buttons, fields and single links are at least 44 px high |

**Breakpoints** are Tailwind's: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Phones come first. From `lg` on, lists have room for the open record beside them (`utils/useWide.js`). Tested from 360 to 1920 px.

## 5. Parts

### Classes in `index.css`

| Class | Use |
|---|---|
| `btn` with `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger`, `btn-mark`, `btn-whatsapp` | Buttons, and links that look like one. `btn-sm` is 44 px high instead of 50. `btn-mark` is for dark ground |
| `link` | A link in text. Add `tap` when it stands alone, so that a finger can hit it |
| `field`, `field-sm`, `check`, `label`, `help` | Form parts. `aria-invalid` turns the edge red. A `select` with `field` gets our own arrow, and in Chrome, Edge and Safari 27 our own open list: the look of `pop`, rows of 44 px and a tick at the chosen option. Older browsers show their own list |
| `panel` | Ground for a form or an open record |
| `form-frame` with `form-body`, `form-tab`, `form-strip` | The trip form: a white frame with two tabs on top. The chosen tab has the marigold edge and opens into the form. In step 2 a strip with the trip takes the place of the tabs, and is as high |
| `fade-in` | Content that a click has replaced |
| `dialog`, `dialog-scrim` | The entrance of a dialog: it rises a little while it appears, in a quarter of a second |
| `map-name` | A name on the route map, with a halo |
| `rows` | Lines around and between the items of a list |
| `pop` | Menus, suggestions, the calendar |
| `status` with `status-done`, `-wait`, `-error`, `-idle` | The state of a lead, request, agent or coupon |
| `table` | Tables |
| `marked` | Highlighter |
| `skeleton` | Placeholder while loading |
| `cells` with `cell`, `cell-half`, `cell-place` | The search form on phones: one frame, a line between the fields, each label inside its cell. Does nothing from 768 px on |
| `flight-list`, `flight-card`, `flight-figure` | Flights: framed blocks on phones and tablets, rows from 1024 px on. `flight-figure` is for the times and the fare |

### Components in `src/components/`

| Component | Use |
|---|---|
| `SiteFrame` | Header, page and footer of every public page |
| `WorkArea`, `AreaMessage` | Frame of the agent and admin area, and the single message shown instead of it |
| `AuthFrame` | Sign in, sign up, apply |
| `PageHeader` | Dark title band with the trail back to Home |
| `SplitSection`, `FactRows`, `Steps`, `ServiceRows` | Sections of the information pages |
| `FormField` | Label, field, help and error. The ids `x-error` and `x-help` belong to the field `x` |
| `Choice` | Two or three answers as framed options |
| `CustomDatePicker` | One date with a calendar |
| `DateRangePicker` | Departure and return in one calendar. Two months side by side from 720 px on. The return may stay open |
| `CalendarMonth` | The days of one month, used by both |
| `AirportInput` | Place with airport suggestions. `freeText` also takes places that are not in the list, such as a country |
| `SpokenText` | A text area with a Speak button, in English, Hindi and Gujarati. Without the button where the browser cannot turn speech into text |
| `StartCityInput` | `AirportInput` for where a trip starts, with "Use my location" |
| `FlightSearchWidget` | The search form. `compact` is the bar above results |
| `FlightLoading` | While flights are searched: the plane between the two cities, above the placeholders |
| `FlightCard`, `SkeletonCard` | One flight in a list, and its placeholder. On phones times stand on the left, the price on the right, and the buttons below |
| `RecordList`, `Pager` | Many records: a table with a side panel, or a list that opens on phones |
| `Dialog` | A window over the page, for every form or question that a button opens. They never push the page down as a new block. Closes with its button, Escape, a click beside it and the phone's Back. Keeps the focus inside |
| `Notice` | A message in the page: `info`, `wait`, `done` or `error` |
| `CopyButton` | Copies a value and says so |
| `OpenNow` | "Open now, until 8:00 pm". Empty until the holidays are known |
| `ExampleQuote` | The quote with our notes |
| `BankAccount` | One of our accounts. The numbers are in `utils/bankAccounts.js` |
| `QuoteTabs` | "I have a quote" or "I need a price", on top of the trip form. Radio buttons underneath |
| `TripPromise` | The dark side of the trip form: what people get for the chosen tab, and when we reply |
| `ConfirmDialog` | "Are you sure?" before something that is hard to take back |
| `RouteMap`, `SearchStart` | The search page before a search: the non-stop routes as a picture, the cities, and what people ask first. The map has no borders on purpose |
| `LeadResult` | What follows a sent enquiry |

Short messages at the bottom of the screen (toasts) are only for results that cannot be seen on the page: copied, downloaded, saved in the background.

## 6. Which state looks how

| State | How |
|---|---|
| Loading, short | One quiet line: "Loading" |
| Loading flights | `FlightLoading`: "Looking for flights", a plane on its way between the two cities, and placeholders. After 8 seconds a way to ask a person |
| Empty | A sentence that says what will appear here, and the next step |
| Failed | What happened, and "Try again" |
| Wrong field | Red edge, a sentence below, and the focus moves to the first one |
| Saving | The button says "Saving" and cannot be pressed twice |
| Cannot be undone | A red notice with the question, "Yes, delete" and "Keep it" |
| Not saved yet | The words beside the Save button, and a question before the tab closes |

## 7. Accessibility

- One `h1` for each page, and headings in order.
- A visible focus ring on everything, at once and in both themes.
- The spoken name of a button starts with its visible text. Put the rest in a `sr-only` span: "Delete ENQ-10002".
- Results, errors and status changes are announced (`role="status"` or `role="alert"`).
- The WhatsApp button fades out while it would cover a link, a button or a field.

## 8. Adding something

1. Look for a class or component above first.
2. Use tokens, never a colour code.
3. Add icons only when they help. See "Add an icon" in the [README](README.md).
4. Check it at 360 and 1440 px, in light and dark, and with the keyboard.
