# CC Counter

A simple web app for tracking cold-call KPIs during a session, logging in
with a local username/password, and submitting the session totals to a
Google Sheet.

- **Frontend:** React + Vite, baby blue / white theme
- **Backend:** Node.js + Express, local username/password auth (bcrypt) and
  appends rows to Google Sheets via a service account

KPIs tracked per session: Dials, Connects, Voicemails, Appointments Set, Not
Interested, Follow-ups Scheduled.

## How it works

1. Users create an account (name, username, password) or sign in with an
   existing one. Passwords are hashed with bcrypt and stored locally in
   `backend/data/users.json` — nothing goes through a third party.
2. On successful login, the backend issues a short-lived signed session
   cookie.
3. The user taps `+` / `−` counters through their call session. Nothing is
   saved yet — it's just in-memory state in the browser.
4. On "End Session", the app shows a summary. Submitting sends the totals to
   the backend, which appends one row to a Google Sheet using a **service
   account** (a separate Google identity you create and share the sheet
   with) — this is unrelated to how users log in to the app.

## Project layout

```
backend/     Express API (local auth + Google Sheets integration)
frontend/    React app (Vite)
```

## 1. Google Sheets setup (one-time)

The app doesn't need Google sign-in, but it does write to a Google Sheet, so
you need a Google Cloud project and a service account with access to that
sheet.

### a) Enable the Sheets API

In https://console.cloud.google.com/, create/select a project, then go to
APIs & Services > Library > search "Google Sheets API" > Enable.

### b) Create a service account

APIs & Services > Credentials > Create Credentials > Service account.

- Give it any name (e.g. `cc-counter-sheets`).
- No project roles are required (access is granted at the sheet level, see
  below).
- After creating it, open the service account > Keys > Add Key > Create new
  key > JSON. This downloads a JSON file containing `client_email` and
  `private_key` — you'll copy those into `backend/.env`.

### c) Create and share the Google Sheet

- Create a new Google Sheet. Add a header row, e.g.:
  `Submitted At | Name | Username | Session Start | Session End | Duration | Dials | Connects | Voicemails | Appointments Set | Not Interested | Follow-ups Scheduled`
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

- `SESSION_SECRET` — any long random string (e.g.
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `GOOGLE_SHEETS_SPREADSHEET_ID` — from step 1c
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` — from
  the JSON key downloaded in step 1b (keep the `\n` sequences in the private
  key as-is, wrapped in quotes)

`frontend/.env` has no required values for local development — leave
`VITE_API_BASE_URL` blank to use the Vite dev proxy.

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

Open the URL Vite prints (typically http://localhost:5173), click "Need an
account? Create one", and sign up.

The Vite dev server proxies `/api/*` requests to the backend on port 4000, so
the session cookie works without any CORS configuration in development.

## 4. Production notes

The backend also serves the built frontend as static files, so the simplest
deployment is a single Node process:

```bash
cd frontend && npm run build
cd ../backend && npm start
```

Set `NODE_ENV=production` in `backend/.env` so the session cookie is marked
`Secure`/`SameSite=None` — this requires serving the app over HTTPS.

`backend/data/users.json` is a flat file store, fine for a small team. If you
need concurrent writes at scale or account recovery flows, swap it for a real
database — the `backend/src/services/users.js` module is the only place that
would need to change.

## Security notes

- The service account key (`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`) and
  `SESSION_SECRET` are secrets — never commit `.env` files (already covered
  by `.gitignore`).
- `backend/data/users.json` contains bcrypt password hashes, not plaintext,
  but it's still gitignored and should be treated as sensitive — back it up
  if you rely on it.
- Anyone with the app URL can currently create an account (open
  registration). If you want to restrict who can sign up, that's a small
  change to `backend/src/routes/auth.js`.
