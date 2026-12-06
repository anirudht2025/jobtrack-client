# JobTrack client

The client is the JobTrack web application. It is a React 19 single-page app built with Vite, Redux Toolkit, React Router, Tailwind CSS, Axios, and Recharts.

## Features

- User registration, login, logout, profile editing, and Google Sign-In.
- Application tracking with filtering, sorting, pagination, status history, and resume association.
- Dashboard summaries, charts, insights, and a calendar view.
- Browser reminders for upcoming application events while JobTrack is open.
- Light and dark themes.

## Prerequisites

- Node.js 20 or newer is recommended.
- The JobTrack server must be running for authentication and data-backed pages to work.

## Setup

From this directory:

```bash
npm install
```

Create a `.env.local` file in `client/`:

```dotenv
VITE_API_BASE_URL=http://localhost:5001
VITE_GOOGLE_CLIENT_ID=your-google-web-client-id
```

`VITE_API_BASE_URL` should point to the server origin, without a trailing slash. `VITE_GOOGLE_CLIENT_ID` is required for the Google Sign-In button. Do not put private credentials in Vite environment variables; variables prefixed with `VITE_` are exposed to the browser bundle.

## Development

```bash
npm run dev
```

Vite serves the app at `http://localhost:5173` by default.

Other commands:

```bash
npm run build      # Create a production build in dist/
npm run preview    # Preview the production build locally
npm run lint       # Run ESLint
```

## Application structure

```text
src/
├── api/            Axios client, credentials, and CSRF handling
├── app/            Redux store configuration
├── components/     Reusable UI components
├── features/       Redux slices, including auth and theme state
├── layouts/        Shared application layout and navigation
└── pages/          Route-level screens
```

The main routes are `/`, `/login`, `/register`, `/dashboard`, `/applications`, `/applications/new`, `/applications/:applicationId/edit`, `/calendar`, `/insights`, and `/profile`.

## API and authentication

Requests use Axios with `withCredentials: true`, so the browser sends the session cookie to the server. Mutating requests automatically obtain and send a CSRF token through `src/api/axiosInstance.js`.

The client expects the server to allow the Vite origin (`http://localhost:5173`) during development. If the server runs on another origin, update `VITE_API_BASE_URL` and the server's CORS configuration accordingly.

## Production build

Run `npm run build` and serve the generated `dist/` directory with a static web server. Set `VITE_API_BASE_URL` to the deployed server origin at build time, configure `VITE_GOOGLE_CLIENT_ID`, and make sure the server's `CLIENT_ORIGIN` matches the deployed client origin.

