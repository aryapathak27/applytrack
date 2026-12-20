# ApplyTrack — Architecture & Implementation Plan

**Goal:** Build a production-grade MERN internship/job application tracker (`ApplyTrack`) with JWT auth, full CRUD, search/filter/sort/pagination, MongoDB aggregation analytics, strict Zod validation, centralized error handling, a crisp React + Vite UI, and stretch features (follow-up reminders + CSV export).

**Tech Stack:**
- **Backend:** Node.js, Express, TypeScript, Mongoose (MongoDB + `mongodb-memory-server` fallback/test engine), Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan`, Vitest + Supertest
- **Frontend:** React 19, TypeScript, Vite, React Router, TanStack Query, Axios, Tailwind CSS v4, Lucide React, Vitest + React Testing Library

---

## Architecture Decision Records (ADRs)

### ADR-001: Database Strategy (`MONGODB_URI` + `mongodb-memory-server` Fallback)
- **Decision:** Connect to `process.env.MONGODB_URI` when configured (Atlas or local `mongod`); automatically start `mongodb-memory-server` when `MONGODB_URI` is unset (or `USE_IN_MEMORY_DB=true`), with automatic demo dataset seeding in ephemeral mode.
- **Why:** Allows seamless submission/deployment with MongoDB Atlas while guaranteeing zero-config local execution and deterministic automated integration tests running against a real MongoDB engine (preserving genuine `$facet`/`$group` aggregation pipelines).

### ADR-002: Layered Backend Architecture & Consistent Envelope
- **Decision:** `Routes → Validators (Zod) → Controllers → Services → Mongoose Models`, paired with a centralized `errorHandler`.
- **Response Contract:**
  - Success: `{ success: true, data: ... }`
  - Error: `{ success: false, error: { code, message, details?, requestId } }`
- **Why:** Keeps HTTP handling decoupled from business logic and MongoDB queries, making unit/integration testing clean and ensuring every error (Zod, Mongoose Cast/Validation/Duplicate Key, JWT, unknown 500) returns a consistent shape.

### ADR-003: Auth & IDOR Protection
- **Decision:** `bcryptjs` (cost 12) for password hashing, stateless JWT Bearer tokens signed with `JWT_SECRET`, and mandatory `userId` scoping on every query (`{ _id: id, userId: req.user.userId }`).
- **Why:** Prevents insecure direct object references (IDOR) across users and enforces strict ownership at the database query layer.

### ADR-004: Dashboard Stats via MongoDB Aggregation Pipeline
- **Decision:** Compute status counts, monthly application velocity (`YYYY-MM`), and follow-up KPIs inside MongoDB using `Application.aggregate` (`$match` + `$facet`).
- **Why:** Offloads grouping and temporal bucketing directly to MongoDB as required, avoiding pulling full collections into Node memory.

### ADR-005: Frontend State & Visual Identity
- **Decision:** Axios API client + TanStack Query for server state, React Router for protected navigation, Tailwind CSS v4 with a "Precision Career Ledger" aesthetic (`Fira Sans` + `Fira Code`, cobalt primary `#2563EB`, signal orange `#EA580C`, semantic stage pills with icons + labels).
- **Why:** Guarantees crisp loading skeletons without refetch flashes, contextual empty states, actionable retryable error states, and zero generic UI templates.

---

## Phased Delivery Order (Core First, Then Stretch)

1. **Core Backend Foundation:** Env config, DB connector, `AppError` hierarchy, centralized `errorHandler`, `User` & `Application` models.
2. **Core Auth (TDD):** Register, Login, `/me` protected route, rate limiting, bcrypt, JWT middleware.
3. **Core Applications CRUD & List Querying (TDD):** Create, Get, Update, Delete, ownership checks, regex-safe search, status filtering, allowlisted sorting, pagination.
4. **Core Dashboard Aggregation (TDD):** MongoDB `$facet` pipeline for counts per status + applications per month (`YYYY-MM`).
5. **Stretch Backend Features (TDD):** Follow-up reminders endpoint (`/api/applications/reminders`) + CSV export endpoint (`/api/applications/export`) with formula-injection protection.
6. **Frontend Implementation:** Auth pages, AppShell, Dashboard (KPIs, interactive pipeline breakdown, monthly bar chart, follow-up radar), Applications tracker (search, status pills, sort, pagination, create/edit/detail modals, CSV export).
7. **Verification:** Backend Vitest + Supertest suite, Frontend Vitest + RTL suite, TypeScript (`tsc --noEmit`), ESLint, production build, and live browser UI verification.
