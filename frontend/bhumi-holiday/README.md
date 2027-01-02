# Bhumi Holiday – Frontend

Modern React frontend for the Bhumi Holiday flight booking platform.

## Tech Stack

- **React 18** + **Vite**
- **Tailwind CSS** – styling, with our own colours, fonts and sizes. Read [DESIGNSYSTEM.md](DESIGNSYSTEM.md) before you change how something looks
- **React Router v6** – client-side routing
- **Axios** – HTTP client
- **React Hot Toast** – notifications

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Install & Run

```bash
cd bhumi-holiday
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

> Make sure the Spring Boot backend is running on `http://localhost:8084`

### Build for Production

```bash
npm run build
npm run preview
```

### Add an icon

Write `<i className="fas fa-name" />`, then add its picture. The build stops if one is missing. Needs Node 21 or newer.

```bash
npm pack @fortawesome/fontawesome-free@6.5.0
tar -xzf fortawesome-fontawesome-free-6.5.0.tgz
node scripts/icons.mjs package
```

Delete the downloaded file and the `package` folder afterwards.

## Project Structure

```
src/
├── tokens.css       # Every colour, font, corner and shadow, for light and dark
├── index.css        # Buttons, fields, tables and other shared classes
├── components/      # Shared parts. DESIGNSYSTEM.md lists them
├── pages/           # One file for each page
│   ├── agent/       # Everything under /agent, loaded only there
│   └── admin/       # Everything under /admin, loaded only there
├── services/api.js  # All calls to the server
├── store/           # Session and coupon, and the settings an admin can change
└── utils/           # Rules, texts and data: fares, office hours, messages, routes, bank accounts
```

## API Endpoints (Backend)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/find/{from}/{to}/{date}/{adult}/{child}/{infrant}/{coupon}` | GET | Search flights |
| `/search/{keyword}` | GET | Airport autocomplete |
| `/coupen` | GET | Get all coupons |
| `/auth/send-otp` | POST | Send OTP to email |
| `/auth/verify-otp` | POST | Verify OTP |
| `/auth/signup` | POST | Register user |
| `/user/profile` | GET | Get user profile |
| `/user/coupon` | GET | Get user coupon |

> **Dev mode**: If auth endpoints don't exist yet, OTP is mocked via `sessionStorage`. The mock OTP is shown in a toast notification.

## Environment Variables

Create `.env.local` if you need to override the API base URL:

```
VITE_API_URL=http://localhost:8084
```
