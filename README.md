# ApplyTrack

ApplyTrack is a full-stack MERN job and internship application tracker built to replace fragile spreadsheets with a structured 5-stage pipeline (`Saved → Applied → Interview → Offer → Rejected`), MongoDB aggregation analytics, follow-up reminders, and filtered CSV exports.

## Key Features

- **Authentication & Route Protection**: Registration and login backed by `bcryptjs` password hashing (cost 12), signed JWT Bearer tokens, `GET /api/auth/me` profile hydration, auth rate limiting, and per-user query isolation (`userId` ownership enforcement on every read/write).
- **Applications CRUD**: Full lifecycle management for `company`, `role`, `location`, `source`, `status`, `appliedDate`, `followUpDate`, `notes`, and protocol-safe `jobLink` (`http://` / `https://` only).
- **Search, Filter, Sort & Pagination**: Regex-safe case-insensitive search across company, role, location, source, and notes; status pill filtering; due-follow-up filtering; allowlisted sorting; and offset pagination metadata.
- **MongoDB Aggregation Analytics**: `GET /api/applications/stats` computes counts per status, monthly application velocity (`YYYY-MM` with interview/offer breakdowns), response/offer rates, and follow-up counts using a single MongoDB `$facet` aggregation pipeline.
- **Validation & Centralized Error Handling**: Zod request validation (`body`, `query`, `params`) paired with a centralized Express error handler returning uniform `{ success: false, error: { code, message, details, requestId } }` JSON responses across Zod, Mongoose (`CastError`, `ValidationError`, `11000`), JWT, and malformed JSON errors.
- **Follow-Up Reminders & CSV Export**:
  - `GET /api/applications/reminders` surfaces overdue and upcoming (7-day window) follow-ups with one-click snooze (+3 days) or completion.
  - `GET /api/applications/export` generates RFC-4180 CSV downloads matching active filters with formula-injection neutralization.
- **React + Vite Ledger UI**: Built with React 19, TypeScript, React Router, TanStack Query, Axios interceptors, and Tailwind CSS v4, featuring loading skeletons, contextual empty states, retryable error states, accessible focus-managed modals, and responsive desktop/mobile layouts.

---

## Tech Stack

- **Runtime**: Node.js 22+
- **Backend**: Express 4, TypeScript, Mongoose 8, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database**: MongoDB (via `MONGODB_URI` for Atlas/local `mongod`, with automatic `mongodb-memory-server` fallback for zero-setup preview and tests)
- **Frontend**: React 19, TypeScript, Vite 7, React Router 7, TanStack Query 5, Axios, Tailwind CSS v4, Lucide React
- **Testing & Quality**: Vitest, Supertest, React Testing Library, ESLint 9, TypeScript strict mode (`tsc --noEmit`)

---

## Prerequisites

- **Node.js** 20+ (tested on Node 26.14.0) and **npm** 10+
- **MongoDB** (optional for local preview — provide a MongoDB Atlas or local URI in `server/.env`, or leave `MONGODB_URI` blank to run automatically with `mongodb-memory-server` and pre-seeded demo data)

---

## Getting Started

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment (Optional)

Copy the sample environment file if you want to connect to MongoDB Atlas or customize secrets:

```bash
cp server/.env.example server/.env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | Express API listening port | `5001` |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `MONGODB_URI` | MongoDB connection string (Atlas or local) | `""` (auto-uses in-memory MongoDB) |
| `USE_IN_MEMORY_DB` | Force `mongodb-memory-server` even when `MONGODB_URI` is set | `false` |
| `JWT_SECRET` | Signing secret for JWT tokens (required min 16 chars in prod) | `applytrack-dev-secret-change-in-production` |
| `JWT_EXPIRES_IN` | JWT token lifetime | `7d` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `SEED_DEMO_DATA` | Auto-seed demo internship data when running in-memory DB | `true` |

### 3. Run Development Servers

```bash
npm run dev
```

- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **API Health Check**: [http://localhost:5001/api/health](http://localhost:5001/api/health)
- **Demo Account** (seeded automatically in in-memory mode, or via `npm run seed`):
  - **Email**: `demo@applytrack.dev`
  - **Password**: `DemoPass123!`

---

## Architecture Overview

### Directory Structure

```text
├── package.json                 # Root workspace orchestration scripts
├── docs/plans/                  # Architecture decision records (ADRs)
├── server/
│   ├── src/
│   │   ├── app.ts               # Express app factory (security headers, CORS, routes, error handler)
│   │   ├── index.ts             # Server bootstrap & graceful shutdown
│   │   ├── config/              # Zod-validated env & MongoDB/in-memory connector
│   │   ├── models/              # User & Application Mongoose schemas + indexes
│   │   ├── validators/          # Zod schemas for auth, CRUD, query params, reminders, export
│   │   ├── middleware/          # JWT auth guard, Zod validator, rate limiters, centralized error handler
│   │   ├── services/            # Auth, Applications CRUD/query/reminders/export, MongoDB $facet stats
│   │   ├── controllers/         # HTTP request/response orchestration
│   │   ├── routes/              # /api/auth and /api/applications route definitions
│   │   ├── utils/               # AppError classes, CSV serializer, demo seeder
│   │   └── __tests__/           # Supertest + MongoMemoryServer integration tests
└── client/
    ├── src/
    │   ├── lib/                 # Axios client (interceptors + normalized ApiClientError) & QueryClient
    │   ├── context/             # AuthContext & ToastContext
    │   ├── hooks/               # useDebounce & TanStack Query application hooks
    │   ├── components/          # AppShell, ProtectedRoute, Dashboard charts, Table, Modals, StateViews
    │   ├── pages/               # LoginPage, RegisterPage, DashboardPage, ApplicationsPage
    │   └── __tests__/           # Vitest + React Testing Library component & state tests
```

### API Reference

All responses follow a consistent JSON envelope (`{ success: true, data }` or `{ success: false, error: { code, message, details?, requestId } }`).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database mode health check |
| `POST` | `/api/auth/register` | Public | Register account, hash password, issue JWT |
| `POST` | `/api/auth/login` | Public | Verify credentials, issue JWT |
| `GET` | `/api/auth/me` | Bearer | Fetch current authenticated user |
| `GET` | `/api/applications` | Bearer | Search, filter (`status`, `dueOnly`), sort, paginate |
| `POST` | `/api/applications` | Bearer | Create a new job/internship application |
| `GET` | `/api/applications/stats` | Bearer | MongoDB `$facet` aggregation (status counts + monthly series) |
| `GET` | `/api/applications/reminders` | Bearer | Overdue & upcoming follow-ups (`?days=7`) |
| `GET` | `/api/applications/export` | Bearer | Download filtered applications as CSV |
| `GET` | `/api/applications/:id` | Bearer | Fetch single application (owner-scoped) |
| `PATCH` | `/api/applications/:id` | Bearer | Update application fields or stage |
| `DELETE` | `/api/applications/:id` | Bearer | Delete application (owner-scoped) |

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Express API (`:5001`) and Vite frontend (`:5173`) concurrently |
| `npm test` | Run backend Supertest + MongoDB tests and frontend RTL tests |
| `npm run lint` | Run ESLint across both `server` and `client` |
| `npm run typecheck` | Run TypeScript typechecking (`tsc --noEmit` / `tsc -b --noEmit`) |
| `npm run build` | Compile production `server/dist` and `client/dist` bundles |
| `npm run seed` | Seed the demo account into the configured MongoDB instance |
