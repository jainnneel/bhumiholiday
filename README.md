# Bhumi Holidays

Website, API and WhatsApp assistant of Bhumi Holidays, a travel agency in Ahmedabad.

- Website: <https://www.bhumiholidays.in>
- API: `https://api.bhumiholidays.in`
- What every feature does, in detail: [Functional specification](docs/FUNCTIONAL_SPECIFICATION.md)

Visitors search live fares for flights within India and send enquiries. The team answers on WhatsApp or by phone, takes payment by bank transfer or UPI, and issues the ticket. The website does not take payments or make bookings by itself.

## Features

| Who | What they can do |
|---|---|
| Visitor | Search domestic flights, filter and share fares, send enquiries (flight, quote check, group, contact), read route and help pages |
| Traveller (signed in) | Everything above, plus My trips with e-tickets and check-in reminders, and a personal coupon if they were given one |
| Travel agent (approved) | Search at agent prices with automatic coupons, send booking requests, ask for hotel and package rates, download issued tickets |
| Admin | Handle leads, agents, agent bookings, coupons and settings, and create e-tickets |
| WhatsApp customer | Chat with an assistant that searches flights and prepares a booking summary for the team |

## How it fits together

```mermaid
flowchart LR
    V[Visitor, traveller, agent, admin] --> W[Website<br/>React, on Vercel]
    W -->|HTTPS, JSON| A[API<br/>Spring Boot, behind nginx]
    C[WhatsApp customer] --> M[WhatsApp Cloud API]
    M -->|webhook| A
    A --> M
    A --> D[(PostgreSQL)]
    A --> F[Flight supplier]
    A --> P[Airport search]
    A --> L[Language model]
    A --> E[Email, SMTP]
```

| Part | Technology |
|---|---|
| Website | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Framer Motion |
| API | Java 17, Spring Boot 3.4.3, Spring Data JPA, Spring AI 1.0.3, Gradle 8.13 |
| Database | PostgreSQL. Tables are created and extended by Hibernate at start (`ddl-auto=update`) |
| Tickets | Thymeleaf template turned into a PDF by Flying Saucer |
| Tests | JUnit 5 and Mockito for the API, Playwright for the website |

## Folders

| Path | Contents |
|---|---|
| `src/main/java/com/test/coupen/` | The API |
| `├ resources/` | Controllers for sign-in, search, leads, tickets, settings and tools (this is a Java package, not the resources folder) |
| `├ service/`, `entity/`, `repository/`, `dto/`, `auth/` | Rules, tables, queries, request and response shapes |
| `├ agency/` | Everything about travel agents: accounts, coupons, prices, bookings |
| `├ ai/` | The assistant: prompt, tools, booking state. See its [README](src/main/java/com/test/coupen/ai/README.md) |
| `└ whatsapp/` | Receiving and sending WhatsApp messages |
| `src/main/resources/` | Settings, the assistant's prompt, the ticket template |
| `src/test/` | API tests |
| `frontend/bhumi-holiday/` | The live website. See its [README](frontend/bhumi-holiday/README.md) |
| `frontend/*.html` | Older single-page tools, not part of the live website |
| `bhumi-holidays-qa-audit/` | QA audit of December 2026 and the [Playwright scripts](bhumi-holidays-qa-audit/playwright-tests/README.md) |
| `product-audit/` | Earlier product and UX audit |
| `docs/` | Functional specification |
| `deploy.ps1` | API deploy script. **Outdated, see [Release](#release)** |

## Run it on your computer

You need Java 17, Node.js 18 or newer, and PostgreSQL. The Gradle wrapper downloads Gradle by itself.

### 1. Database

Create an empty database called `tvc`:

```powershell
createdb -U postgres tvc
```

The API connects to `localhost:5432/tvc`. To use another database, set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`. The tables appear at the first start.

### 2. Settings

Create `secrets.local.properties` in this folder. Git ignores it.

```properties
MAIL_PASSWORD=your-mail-app-password
ADMIN_EMAILS=you@example.com
```

Both are optional for a first start. Without a working `MAIL_PASSWORD` no email goes out, so you have to read the sign-in code from the newest row of the `otp_store` table. With a new database and no `ADMIN_EMAILS`, nobody can open `/admin`.

### 3. API

```powershell
.\gradlew.bat bootRun
```

It listens on <http://localhost:8084>. Check it with <http://localhost:8084/site-settings>.

### 4. Website

> **The website uses the live API unless you tell it otherwise.** Enquiries you send would then become real leads, and the team would get emails about them.

```powershell
cd frontend/bhumi-holiday
```

```powershell
npm install
```

```powershell
$env:VITE_API_URL='http://localhost:8084'; npm run dev
```

Open <http://localhost:3000>. Do not put this address in a `.env` or `.env.local` file: Git does not ignore them, and a release build would read them too.

In this mode the website shows you as signed in even when your email has no account. The API still refuses your requests, so create an account first.

## Settings

Set these as environment variables or in `secrets.local.properties`. Environment variables win. Restart the API after a change.

| Name | Purpose | Default |
|---|---|---|
| `ADMIN_EMAILS` | Accounts that can use `/admin`, separated by commas. Removing an email takes the access away. Emptying the whole list changes nothing | none |
| `LEAD_ALERT_EMAILS` | Who gets an email for each new lead | none |
| `AGENT_APPROVAL_EMAILS` | Who gets an email for each agent application | none |
| `SITE_URL` | Website address used in emails | `https://www.bhumiholidays.in` |
| `MAIL_PASSWORD` | Password of the mail account that sends codes, alerts and tickets | none |
| `LLM_PROVIDER` | Model behind the assistant: `hosted`, `groq`, `gemini` or `local` | `hosted` |
| `HOSTED_LLM_BASE_URL`, `HOSTED_LLM_MODEL`, `HOSTED_LLM_API_KEY` | For `hosted` | see `application-llm-hosted.properties` |
| `GROQ_API_KEY`, `GROQ_MODEL` | For `groq` | key: none |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | For `gemini` | key: none |
| `LOCAL_MODEL` | For `local` (Ollama) | `travel-agent` |
| `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` | Sending WhatsApp messages. Always set your own token | |
| `WHATSAPP_VERIFY_TOKEN` | Registering the webhook with Meta | |
| `WHATSAPP_APP_SECRET` | Checks that a webhook call really comes from Meta. Always set it on a server | none, no check |
| `WOOHOO_*` | Gift voucher balance tool | see `application.properties` |

Some limits have a property instead, such as `app.login-session.days` (30) and `app.old-data.cron` (03:30 every night). Admins change the reply time, holidays, train messages and agent limits on the website, without a restart.

Business details, opening hours, bank details, routes and packages are in the website's code:

| To change | File in `frontend/bhumi-holiday/src/` |
|---|---|
| Phone, address, email, opening hours, owner, GST number, reviews | `utils/constants.js` |
| Bank and UPI details | `utils/bankAccounts.js` |
| Colours, fonts, corners | `tokens.css`. See [DESIGNSYSTEM.md](frontend/bhumi-holiday/DESIGNSYSTEM.md) |
| Services and booking steps | `utils/services.js` |
| Route pages | `utils/flightRoutes.js` |
| Holiday packages | `utils/packages.js` |
| Page titles, descriptions and data for Google | `utils/pageMeta.js` |

The address and phone number are also in `src/main/resources/templates/ticket-template.html`. When you add a public page, add it to `public/sitemap.xml` too. The build stops if the two do not match.

## Tests

API tests. They need no database. They also do not start the whole application, so start it once yourself before a release:

```powershell
.\gradlew.bat test
```

Website build, which also checks the public pages and the sitemap:

```powershell
npm --prefix frontend/bhumi-holiday run build
```

Website regression suite. By default it runs against the live website and blocks everything it would submit:

```powershell
cd bhumi-holidays-qa-audit/playwright-tests
```

```powershell
npm install
```

```powershell
npx playwright install
```

```powershell
npx playwright test --project=chromium
```

Some other scripts in that folder change live data or send emails. Its [README](bhumi-holidays-qa-audit/playwright-tests/README.md) lists them.

## Release

**Website:** push to `main`. Vercel builds and publishes it. A failed build leaves the live site as it was.

**API:** by hand.

1. Run the tests, start the API once on your computer, then build the jar:

   ```powershell
   .\gradlew.bat clean bootJar
   ```

2. Copy `build/libs/coupen-0.0.1-SNAPSHOT.jar` to the server under a new name. Compare the SHA-256 of both files.
3. Keep a copy of the running jar, so that you can go back.
4. Put the new jar in place of `bhumi.jar` and restart the application.
5. Wait for `Started CoupenApplication` in the log, then open `/site-settings` on the API and search one flight on the website.

> **Do not use `deploy.ps1` as it is.** It expects the name `coupen-0.0.1-SNAPSHOT.jar`, but the server runs `bhumi.jar`. The script would stop a different process and leave the old API running. Correct the names in it first.

If a release changes both, publish the API first, so that the website never calls something that is not there yet. New database columns are added at start. Renamed or removed columns are not, so those need a manual change.

## Rules for changes

- Never commit a password, key or token. Use the settings above.
- Never commit customer data, such as tickets, leads or screenshots with names.
- Prices, coupons and permissions are decided by the API. The website only shows them.
- If a form collects something new, or a new service receives data, update the privacy policy (`pages/PrivacyPage.jsx`).
- The 12-month limit for old enquiries is in both `OldDataCleaner.java` and the privacy policy. Change them together.

## More documents

- [Functional specification](docs/FUNCTIONAL_SPECIFICATION.md)
- [WhatsApp assistant, for developers](src/main/java/com/test/coupen/ai/README.md)
- [QA audit, summary](bhumi-holidays-qa-audit/01-executive-summary.md) and [retest](bhumi-holidays-qa-audit/12-retest-report.md)
- [Business rules that need a decision](bhumi-holidays-qa-audit/07-business-logic-audit.md)
