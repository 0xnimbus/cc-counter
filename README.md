# CC Counter

A simple web app for tracking cold-call KPIs during a session, logging in
with a local username/password, and submitting the session totals to a
Google Sheet.

- **Frontend:** React + Vite, baby blue / white theme
- **Backend:** Node.js + Express, local username/password auth (bcrypt) and
  appends rows to Google Sheets via a Google Apps Script Web App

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
   the backend, which POSTs one row to a small **Google Apps Script Web App**
   bound to your sheet — this is unrelated to how users log in to the app,
   and needs no Google Cloud project or service account.

## Project layout

```
backend/              Express API (local auth + Sheets bridge)
frontend/              React app (Vite)
google-apps-script/    Code.gs — paste this into your sheet's Apps Script editor
```

## 1. Google Sheets setup (one-time)

### a) Create the sheet

- Create a new Google Sheet. Add a header row, e.g.:
  `Submitted At | Name | Username | Session Start | Session End | Duration | Dials | Connects | Voicemails | Appointments Set | Not Interested | Follow-ups Scheduled`

### b) Attach and deploy the Apps Script

- In the sheet: **Extensions > Apps Script**.
- Delete the placeholder code and paste in the contents of
  [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
- Replace `SHARED_SECRET` in the script with a long random string (e.g. run
  `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`
  locally and paste the result in). Save.
- Click **Deploy > New deployment**.
  - Type: **Web app**
  - Execute as: **Me**
  - Who has access: **Anyone**
  - Click **Deploy**, then **Authorize access** and approve the permissions
    prompt (it's your own script, acting on your own sheet).
- Copy the **Web app URL** it gives you (ends in `/exec`).

The deployed URL is only useful to whoever has both the URL and the shared
secret, so keep the secret out of version control (it already is — see
Security notes below).

## 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `backend/.env`:

- `SESSION_SECRET` — any long random string (e.g.
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `GOOGLE_APPS_SCRIPT_URL` — the Web app URL from step 1b
- `GOOGLE_APPS_SCRIPT_SECRET` — the same secret you put in `Code.gs`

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

- `GOOGLE_APPS_SCRIPT_SECRET` and `SESSION_SECRET` are secrets — never commit
  `.env` files (already covered by `.gitignore`). The `SHARED_SECRET` you
  paste into `Code.gs` lives only in the Apps Script editor (a separate copy
  from this repo), not in version control — don't hardcode the real value
  into the tracked `google-apps-script/Code.gs` file.
- The Apps Script Web App is deployed with "Anyone" access, meaning anyone
  who has *both* the deployment URL and the shared secret can append rows to
  your sheet. The URL isn't guessable, but treat it as a credential — the
  shared-secret check in `Code.gs` is what actually gates writes.
- `backend/data/users.json` contains bcrypt password hashes, not plaintext,
  but it's still gitignored and should be treated as sensitive — back it up
  if you rely on it.
- Anyone with the app URL can currently create an account (open
  registration). If you want to restrict who can sign up, that's a small
  change to `backend/src/routes/auth.js`.
