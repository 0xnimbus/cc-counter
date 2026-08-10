# CC Counter

A simple web app for tracking cold-call KPIs during a session, signing in with
Google, and submitting the session totals to a Google Sheet.

- **Frontend:** React + Vite, baby blue / white theme
- **Backend:** Node.js + Express, verifies Google sign-in and appends rows to
  Google Sheets via a service account

KPIs tracked per session: Dials, Connects, Voicemails, Appointments Set, Not
Interested, Follow-ups Scheduled.

## How it works

1. User signs in with their Google account (Google Identity Services).
2. The backend verifies the Google ID token and issues its own short-lived
   session cookie — no Google Sheets permission is requested from the user.
3. The user taps `+` / `−` counters through their call session. Nothing is
   saved yet — it's just in-memory state in the browser.
4. On "End Session", the app shows a summary. Submitting sends the totals to
   the backend, which appends one row to a Google Sheet using a **service
   account** (a separate Google identity you create and share the sheet with).

## Project layout

```
backend/     Express API (auth + Google Sheets integration)
frontend/    React app (Vite)
```

## 1. Google Cloud setup (one-time)

You'll need a Google Cloud project. Create one at
https://console.cloud.google.com/ if you don't already have one.

### a) Enable the Sheets API

APIs & Services > Library > search "Google Sheets API" > Enable.

### b) Create an OAuth client ID (for sign-in)

APIs & Services > Credentials > Create Credentials > OAuth client ID.

- If prompted, configure the OAuth consent screen first (External is fine for
  personal use; add yourself as a test user if it stays in "Testing" mode).
- Application type: **Web application**
- Authorized JavaScript origins:
  - `http://localhost:5173` (frontend dev server)
  - your production URL, once you have one
- No redirect URI is needed (this app uses Google Identity Services' token
  flow, not a redirect flow).
- Copy the generated **Client ID** — you'll use it in both `frontend/.env`
  and `backend/.env`.

### c) Create a service account (for writing to Sheets)

APIs & Services > Credentials > Create Credentials > Service account.

- Give it any name (e.g. `cc-counter-sheets`).
- No project roles are required (access is granted at the sheet level, see
  below).
- After creating it, open the service account > Keys > Add Key > Create new
  key > JSON. This downloads a JSON file containing `client_email` and
  `private_key` — you'll copy those into `backend/.env`.

### d) Create and share the Google Sheet

- Create a new Google Sheet. Add a header row, e.g.:
  `Submitted At | Name | Email | Session Start | Session End | Duration | Dials | Connects | Voicemails | Appointments Set | Not Interested | Follow-ups Scheduled`
- Copy the spreadsheet ID from its URL:
  `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
- Click **Share** and add the service account's `client_email` (from the JSON
  key) as an **Editor**.

## 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `backend/.env`:

- `GOOGLE_CLIENT_ID` — the OAuth client ID from step 1b
- `SESSION_SECRET` — any long random string (e.g.
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `GOOGLE_SHEETS_SPREADSHEET_ID` — from step 1d
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` — from
  the JSON key downloaded in step 1c (keep the `\n` sequences in the private
  key as-is, wrapped in quotes)

Fill in `frontend/.env`:

- `VITE_GOOGLE_CLIENT_ID` — the same OAuth client ID as above

## 3. Run locally

In two terminals:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (typically http://localhost:5173).

The Vite dev server proxies `/api/*` requests to the backend on port 4000, so
sign-in cookies work without any CORS configuration in development.

## 4. Production notes

The backend also serves the built frontend as static files, so the simplest
deployment is a single Node process:

```bash
cd frontend && npm run build
cd ../backend && npm start
```

Set `NODE_ENV=production` in `backend/.env` so the session cookie is marked
`Secure`/`SameSite=None` — this requires serving the app over HTTPS. Update
the OAuth client's Authorized JavaScript origins in Google Cloud Console to
include your production domain.

## Security notes

- The service account key (`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`) and
  `SESSION_SECRET` are secrets — never commit `.env` files (already covered
  by `.gitignore`).
- The app only requests basic profile info from Google at sign-in; it never
  asks the end user for Sheets access. All spreadsheet writes go through the
  service account, scoped to just the one sheet you shared with it.
