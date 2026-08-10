# CC Counter

A simple web app for tracking cold-call KPIs during a session, logging in
with a local username/password, and submitting the session totals to a
Google Sheet.

- **Frontend:** React + Vite, baby blue / white theme
- **Backend:** Node.js + Express, local username/password auth (bcrypt +
  Redis) and appends rows to Google Sheets via a Google Apps Script Web App

KPIs tracked per session: DNA, Call 1, Call 2, Call 3, Emailed, Declined,
Meeting Booked, Texted.

## How it works

1. Users create an account (name, username, password) or sign in with an
   existing one. Passwords are hashed with bcrypt and stored in Redis —
   nothing goes through a third party.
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
backend/               Express API (local auth + Sheets bridge)
  api/index.js          Vercel serverless entry point
  src/app.js             Express app (shared by server.js and api/index.js)
frontend/               React app (Vite)
google-apps-script/     Code.gs — paste this into your sheet's Apps Script editor
```

## 1. Google Sheets setup (one-time)

### a) Create the sheet

- Create a new Google Sheet (or use an existing one). No need to add a header
  row by hand — `Code.gs` writes it automatically the first time it receives
  data, as long as the tab is empty when that happens.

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
- `REDIS_URL` — connection string for a Redis database (see below)
- `GOOGLE_APPS_SCRIPT_URL` — the Web app URL from step 1b
- `GOOGLE_APPS_SCRIPT_SECRET` — the same secret you put in `Code.gs`

For `REDIS_URL`, either run a local Redis (`redis://localhost:6379`) or use a
free hosted one — on Vercel, adding the **Redis** marketplace integration to
your project provisions one and injects `REDIS_URL` automatically
(`vercel integration add redis`, or via the Storage tab in the dashboard).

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

## 4. Deploying to Vercel

The repo is set up as two separate Vercel projects sharing one Redis database:

- **Backend** — root directory `backend/`. `backend/api/index.js` exports the
  Express app as a serverless function; `backend/vercel.json` rewrites all
  `/api/*` requests to it.
- **Frontend** — root directory `frontend/`. Standard static Vite build,
  Vercel auto-detects it.

Steps:

1. `vercel link` in `backend/` to create/link the backend project, then add
   the Redis integration to it (`vercel integration add redis`) if you
   haven't already — this injects `REDIS_URL` for you.
2. Set the rest of the backend env vars in the Vercel dashboard (or
   `vercel env add <NAME>`): `SESSION_SECRET`, `GOOGLE_APPS_SCRIPT_URL`,
   `GOOGLE_APPS_SCRIPT_SECRET`, `NODE_ENV=production`, and `CORS_ORIGIN` set
   to your frontend's deployed URL.
3. `vercel deploy --prod` in `backend/`.
4. `vercel link` in `frontend/` to create/link the frontend project, set
   `VITE_API_BASE_URL` to the backend's deployed URL, then
   `vercel deploy --prod`.
5. Go back and update the backend's `CORS_ORIGIN` to the frontend's final
   URL if it changed, and redeploy the backend.

Because the two projects live on different domains, the session cookie is
sent cross-site — `NODE_ENV=production` is what makes `auth.js` mark it
`Secure`/`SameSite=None`, which browsers require for that to work. This only
functions over HTTPS, which Vercel provides by default.

### Alternative: single Node process (no Vercel)

The backend can also serve the built frontend itself from one process,
useful for hosts like Render or Railway that give you a persistent
filesystem and don't need the serverless split:

```bash
cd frontend && npm run build
cd ../backend && npm start
```

`backend/api/` and `backend/vercel.json` are simply unused in that setup.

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
- Redis stores bcrypt password hashes, not plaintext passwords, but
  `REDIS_URL` is itself a credential (it embeds a password) — never commit
  it, and rotate it if it ever leaks.
- Anyone with the app URL can currently create an account (open
  registration). If you want to restrict who can sign up, that's a small
  change to `backend/src/routes/auth.js`.
