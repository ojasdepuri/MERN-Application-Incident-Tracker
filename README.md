# Incident Tracker

Incident Tracker is a cloud-aware incident management tool for DevOps teams. It provides account-based access, a searchable incident register, a status-change timeline, monitoring-alert ingestion, and an operational dashboard for reviewing service health and recovery trends.

## Features

- Create, edit, view, filter, search, and delete incidents.
- Register and sign in with a username and password; sessions use an HTTP-only cookie.
- Track environment, severity, cloud provider, region, and affected resource.
- Enforce valid status transitions and retain a timeline of updates.
- Display incident counts, MTTR, weekly resolutions, and time-series charts; dashboard data refreshes every 15 seconds.
- Click dashboard metrics and chart values to open matching incident filters.
- Use a responsive dark ombre interface with pastel cards, badges, and charts.
- Accept simplified monitoring alerts through a webhook endpoint.
- Validate API requests and show field-level feedback in the client.
- Load 40 labeled sample incidents with the idempotent demo seeder.
- Run locally with MongoDB or use Docker Compose for a one-command setup.

## Tech stack

- **Database:** MongoDB with Mongoose
- **API:** Node.js, Express, Joi
- **Web:** React, Vite, Axios, React Router, Recharts
- **Security and operations:** Helmet, CORS, Morgan, express-rate-limit
- **Testing:** Jest, Supertest, mongodb-memory-server
- **Deployment:** MongoDB Atlas, Render, Vercel
- **AI development tool:** Code0 by Frigga (cloud-based)

## Architecture

```mermaid
flowchart LR
  Browser[React client] -->|Same-origin /api| Proxy[Vercel API proxy]
  Proxy -->|HTTPS| API[Render Express API]
  API --> Validate[Joi middleware]
  Validate --> Controllers[Controllers]
  Controllers --> Mongoose[Mongoose models]
  Mongoose --> DB[(MongoDB Atlas)]
  DB --> Stats[Aggregation endpoint]
  Stats --> Charts[Recharts dashboard]
```

For local development, the Vite client calls the Express API directly. For deployment, Vercel proxies API calls to Render so the browser uses one origin for the app and its session cookie. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for request/data flow details.

## Folder structure

```text
.
├── client/
│   ├── api/                 # Vercel same-origin API proxy
│   ├── src/api/             # Axios client and API functions
│   ├── src/components/      # Forms, tables, badges, dialogs
│   ├── src/pages/           # Dashboard, auth, and incident routes
│   ├── tests/               # Deployment proxy tests
│   ├── vercel.json          # SPA route fallback
│   ├── Dockerfile
│   └── .env.example
├── server/
│   ├── src/config/          # Environment and database connection
│   ├── src/controllers/     # Incident, stats, alert, and health logic
│   ├── src/middleware/      # Validation and error responses
│   ├── src/models/          # Mongoose schemas
│   ├── src/routes/          # REST route wiring
│   ├── src/utils/           # Errors, status rules, alert mapping
│   ├── tests/
│   ├── seed/
│   ├── Dockerfile
│   └── .env.example
├── docs/
│   ├── screenshots/
│   ├── ARCHITECTURE.md
│   ├── CODE0_LOG.md
│   └── KNOWN_LIMITATIONS.md
├── .github/workflows/ci.yml
├── render.yaml
├── docker-compose.yml
└── package.json
```

## Prerequisites

- Node.js 22 or newer and npm
- MongoDB 7 or a MongoDB Atlas connection string
- Docker Desktop and Docker Compose (optional, for the container setup)

## Setup and installation

From the project root, install all workspace dependencies:

```powershell
npm install
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Create a signing key and add it to `server/.env` as `JWT_SECRET=<generated value>`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

In Command Prompt, the two copy commands are `copy server\.env.example server\.env` and `copy client\.env.example client\.env`.

The server defaults to `mongodb://127.0.0.1:27017/incident-tracker`. Start MongoDB locally before starting the API, or set `MONGODB_URI` in `server/.env` to a reachable MongoDB instance.

To load the sample incidents after the database is running:

```powershell
npm run seed:demo
```

This adds 40 clearly labeled demo incidents for the dashboard. It preserves existing incidents and can be run again without duplicating those samples. `npm run seed` remains available to reset the collection with a fresh seed.

Create a username and password at `/signup`, then use those credentials to sign in. Usernames are 3–32 characters; passwords must be at least 8 characters. Passwords are hashed in MongoDB, and the API uses an HTTP-only session cookie. Existing email-based accounts are migrated to usernames from the part before `@`.

## Environment variables

| Variable | File | Default | Description |
|---|---|---|---|
| `PORT` | `server/.env` | `5000` | Express listening port |
| `NODE_ENV` | `server/.env` | `development` | Runtime environment |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/incident-tracker` | MongoDB connection URI |
| `CORS_ORIGIN` | `server/.env` | `http://localhost:5173` | Allowed browser origin |
| `RATE_LIMIT_WINDOW_MS` | `server/.env` | `900000` | API rate-limit window in milliseconds |
| `RATE_LIMIT_MAX` | `server/.env` | `200` | Maximum requests per client per window |
| `JWT_SECRET` | `server/.env` | Required | Random signing key (at least 32 characters) for user sessions |
| `AUTH_COOKIE_NAME` | `server/.env` | `incident_tracker_session` | HTTP-only login cookie name |
| `AUTH_COOKIE_SECURE` | `server/.env` | `false` locally | Set to `true` when the application is served over HTTPS |
| `AUTH_COOKIE_SAME_SITE` | `server/.env` | `lax` | Cookie cross-site policy; use `none` with `AUTH_COOKIE_SECURE=true` only when client and API are on separate sites |
| `VITE_API_URL` | `client/.env` | `http://localhost:5000/api` | API base URL used at client build time |
| `API_ORIGIN` | Vercel environment | Not set locally | HTTPS origin of the Render API used by the Vercel proxy; do not include `/api` |

Never commit `.env` files or put production credentials in client variables.

## How to run

### Development

With MongoDB available and both `.env` files copied:

```powershell
npm run dev
```

This starts the API on `http://localhost:5000` and the Vite client on `http://localhost:5173`.

Individual services can be started with `npm run start:server` or `npm run start:client`. For a client-only development setup use `npm run dev --workspace client`.

### Docker

From the project root:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the printed value to `server/.env` as `JWT_SECRET=<generated value>`.
For Docker, copy the root `.env.example` to `.env`, add the same generated value, then run:

```powershell
docker compose up --build
```

Open `http://localhost:8080`. The Compose setup starts MongoDB, the API, and Nginx-hosted client, and stores MongoDB data in a named volume. Stop the services with `docker compose down`; add `-v` only when intentionally deleting the database volume.

## How to run tests

```powershell
npm test
npm run test:coverage
npm run test:deploy
npm run build
```

The server tests use `mongodb-memory-server`; the first test run downloads its MongoDB binary if it is not already cached. The deployment proxy tests verify request/body forwarding, cookie handling, and invalid configuration. GitHub Actions runs the server suite, proxy tests, and client build on pushes and pull requests.

## API reference

All endpoints are under `/api`. Incident, stats, and webhook endpoints require a signed-in session. Successful responses use `{ "success": true, "data": ..., "meta": ... }`; errors use `{ "success": false, "message": "...", "errors": [...] }`.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/auth/register` | Create an account with `{ "username": "...", "password": "..." }` and start a session |
| `POST` | `/auth/login` | Sign in with a username and password |
| `POST` | `/auth/logout` | Clear the current session |
| `GET` | `/auth/me` | Return the signed-in user |
| `POST` | `/incidents` | Create an incident |
| `GET` | `/incidents` | List incidents; supports `environment`, `severity`, `status`, `service`, `cloudProvider`, `region`, `q`, `page`, `limit`, and `sort` (`newest` or `oldest`) |
| `GET` | `/incidents/stats` | Counts by status, severity, environment, service, provider; daily counts, MTTR, and resolved-this-week |
| `GET` | `/incidents/:id` | Get one incident |
| `PATCH` | `/incidents/:id` | Update editable incident details |
| `PATCH` | `/incidents/:id/status` | Change status; body accepts `status` and optional `note` |
| `DELETE` | `/incidents/:id` | Delete an incident |
| `POST` | `/webhooks/alerts` | Convert a simplified monitoring payload into an incident |
| `GET` | `/health` | Check API uptime and database connection state |

Allowed transitions are `open → investigating → resolved` and `resolved → investigating` to reopen an incident.

## Screenshots

The screenshots below show the sign-in page, live dashboard, incident list, and new-incident form.

<table>
  <tr>
    <td><img src="docs/screenshots/login.png" alt="Incident Tracker sign-in page" width="480"></td>
    <td><img src="docs/screenshots/dashboard.png" alt="Incident Tracker dashboard with summary metrics and charts" width="560"></td>
  </tr>
  <tr>
    <td align="center">Sign in</td>
    <td align="center">Dashboard</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/incident-list.png" alt="Incident list with search, filters, and status badges" width="560"></td>
    <td><img src="docs/screenshots/new-incident.png" alt="New incident form" width="480"></td>
  </tr>
  <tr>
    <td align="center">Incident list</td>
    <td align="center">Create an incident</td>
  </tr>
</table>

## Deployment notes

The recommended submission setup uses MongoDB Atlas for the database, Render for the API, and Vercel for the React client. The Vercel function in `client/api/` proxies `/api` requests to Render; this keeps the browser and session cookie on the same origin.

### Deploy the API and database

1. Push this repository to a Git provider connected to Render.
2. Create an Atlas project and cluster. Select an AWS region near the expected users, create a database user, and configure Atlas Network Access for Render's outbound connections.
3. In Render, create a Blueprint from this repository's `render.yaml`. Provide `MONGODB_URI` using the Atlas connection string and temporarily set `CORS_ORIGIN` to `http://localhost:5173`. Render generates `JWT_SECRET`; keep it in Render's environment settings.
4. Wait for the service to become healthy at `/api/health`, then copy its HTTPS origin (for example, `https://incident-tracker-api.onrender.com`).

### Deploy the client

1. Import the same repository into Vercel and set the project root directory to `client`.
2. Add these production environment variables in Vercel:
   - `VITE_API_URL=/api`
   - `API_ORIGIN=https://<your-render-service>.onrender.com` (origin only; no `/api` suffix)
3. Deploy the site, then update Render's `CORS_ORIGIN` to the Vercel production origin and redeploy the API.
4. Open the Vercel HTTPS URL, create an account, and sign in. To load sample incidents, run `npm run seed:demo` locally with `MONGODB_URI` temporarily set to the Atlas connection string. Never commit that URI or share it in chat.

For local proxy validation, run `npm run test:deploy`. For production, enable Atlas backups and restrict network access where the hosting plan supports stable outbound IPs. Hosting tiers and usage limits vary; verify current provider pricing before choosing a plan.

## Known limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md). Real-time updates, tenant isolation, and signed/deduplicated webhook delivery are not implemented.

## AI Development Experience

Code0 by Frigga, a cloud-based development tool, was used during this project's development. The activity entries below are intentionally blank: the developer must fill them from real Code0 usage and independently verified results. Do not invent or backfill activity. The same editable log is in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).

### Entry 1
- **Date:**
- **Task:**
- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Entry 2
- **Date:**
- **Task:**
- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Entry 3
- **Date:**
- **Task:**
- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Entry 4
- **Date:**
- **Task:**
- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Entry 5
- **Date:**
- **Task:**
- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**
