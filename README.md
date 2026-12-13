# Evently — Event Ticket Booking System

Evently is a full-stack Event Ticket Booking System built as a TypeScript npm workspaces monorepo (`backend` + `frontend`) for the Incubyte Software Craftsperson Apprenticeship assessment. It provides public event discovery, transactional ticket booking and cancellation with concurrency safety, immutable INR paise price snapshots, and role-based admin event and seat inventory management.

---

## Key Features

### User Workflows
- **Authentication**: Register (`POST /api/auth/register`, always creates `role: "user"`) and sign in (`POST /api/auth/login`) with `bcrypt` password hashing and `HS256` JWTs.
- **Event Discovery**: Debounced keyword search (`name` and `venue`), category filter (`concert`, `conference`, `sports`, `theatre`, `workshop`, `other`), price range, date range, sorting, backend-driven pagination, and URL query synchronization.
- **Event Details & Transactional Booking**: View upcoming event details and book tickets atomically inside a MongoDB transaction, preventing overselling under concurrent requests.
- **My Bookings & Cancellation**: View personal booking history with immutable booking-time ticket prices, filter by status (`confirmed` / `cancelled`), and cancel confirmed bookings before event start via an accessible `<dialog>` confirmation modal that transactionally restores seats.

### Admin Workflows
- **Admin Dashboard**: View Total, Upcoming, and Past event counts, search including past events (`includePast=true`), and manage events.
- **Event Management**: Create events (`POST /api/events`), partially update events (`PUT /api/events/:id`, preserving existing booking price snapshots and blocking past-date moves when confirmed bookings exist), and delete events (`DELETE /api/events/:id`, blocked with `409` whenever booking history exists).
- **Seat Inventory Management**: Atomically add seats (`POST /api/events/:id/add-seats`) for both upcoming and past events.

### Engineering & Resilience
- **Integer Paise Arithmetic**: All prices and totals are stored as integer paise (`1 INR = 100 paise`) with `Number.isSafeInteger` overflow protection (`400 BAD_REQUEST`).
- **Frontend Resilience**: Graceful `VITE_API_BASE_URL` configuration check (`ApiConfigurationError`), React `ErrorBoundary` fallback UI, automatic `401` session/cache clearing, and `GuestOnlyRoute` redirect preservation.

---

## Technology Stack

- **Backend**: Node.js (`>=22`), Express 5, TypeScript (strict), MongoDB & Mongoose 9, Zod 4, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`
- **Frontend**: React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, React Router v7, TanStack Query v5
- **Testing & Quality**: Vitest, Supertest, `mongodb-memory-server` (`MongoMemoryReplSet`), React Testing Library, Playwright (Chromium), ESLint, Prettier

---

## Documentation

- [System Architecture](docs/architecture.md) — Backend/frontend layering, Mermaid diagrams, MongoDB indexes, transactions, and free-tier hosting design.
- [REST API Reference](docs/api-documentation.md) — Complete specification of all 13 endpoints, Zod constraints, envelopes, and business rules.
- [Testing & CI Guide](docs/testing.md) — Unit, integration, coverage, Playwright E2E harness, and GitHub Actions CI details.
- [Development Checklist](docs/checklist.md) — Phase-by-phase implementation progress.

---

## Repository Structure

```text
Evently_Incubyte_Assessment/
├── .github/workflows/ci.yml   # GitHub Actions CI (lint, typecheck, unit, integration, frontend, build, Playwright E2E)
├── .env.example               # Environment variable reference template
├── backend/                   # Express 5 + Mongoose + Zod REST API
│   ├── src/                   # config, controllers, errors, middleware, models, repositories, routes, scripts, services, utils, validators
│   └── tests/                 # unit/ and integration/ (MongoMemoryReplSet)
├── frontend/                  # React 19 + Vite + Tailwind v4 SPA
│   ├── src/                   # api, components, contexts, features, hooks, layouts, pages, routes, types, utils
│   ├── tests/                 # unit/ (Vitest + React Testing Library)
│   └── vercel.json            # SPA rewrite configuration
├── e2e/                       # Playwright Chromium E2E specs, fixtures, and isolated test server
├── docs/                      # architecture.md, api-documentation.md, testing.md, checklist.md
├── prompts/                   # AI conversation export instructions
├── screenshots/               # Optional UI screenshots directory
├── package.json               # Root workspace scripts
└── playwright.config.ts       # Playwright configuration
```

---

## Prerequisites

- **Node.js** `>= 22.0.0` (CI runs Node `22`)
- **npm** `>= 10.0.0`
- **MongoDB**: A MongoDB Atlas cluster or local MongoDB **replica set** (`MONGODB_URI`) is required to run the backend server with multi-document transactions. Automated tests do **not** require an external database (they use `MongoMemoryReplSet`).

---

## Installation & Local Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/Krish-vadsak45/Evently-Incubyte-Assessment.git
cd Evently-Incubyte-Assessment
npm ci
```

### 2. Environment Configuration

Root [`.env.example`](.env.example) documents all variables in one place. Because npm workspace scripts execute inside each workspace directory:
- `npm run dev:backend` (`dotenv.config()` in `backend/src/config/env.ts`) reads `backend/.env`.
- `npm run dev:frontend` (Vite in `frontend/` without a custom `envDir`) reads `frontend/.env`.

Create `backend/.env` and `frontend/.env` (never commit `.env` files or real credentials):

| Variable | App | Required | Default | Notes / Validation | Secret |
|---|---|---|---|---|---|
| `NODE_ENV` | Backend | No | `development` | `development` \| `test` \| `production` | No |
| `PORT` | Backend | No | `5000` | Integer `1–65535` | No |
| `MONGODB_URI` | Backend | Yes (non-test) | — | Replica-set URI (`mongodb+srv://...`) | **Yes** |
| `JWT_SECRET` | Backend | Yes | — | Minimum 32 characters | **Yes** |
| `JWT_EXPIRES_IN` | Backend | No | `1d` | JWT expiration string | No |
| `CLIENT_URL` | Backend | No | `http://localhost:5173` | Comma-separated `http`/`https` CORS origins | No |
| `BCRYPT_ROUNDS` | Backend | No | `12` | Integer `4–15` | No |
| `TRUST_PROXY` | Backend | No | `false` | `'true'` \| `'false'` (set `'true'` behind Render/proxy) | No |
| `ADMIN_NAME` | Seed CLI | Seed only | — | 2–100 chars (`npm run seed:admin --workspace=backend`) | No |
| `ADMIN_EMAIL` | Seed CLI | Seed only | — | Valid email | No |
| `ADMIN_PASSWORD` | Seed CLI | Seed only | — | 8–128 characters | **Yes** |
| `VITE_API_BASE_URL` | Frontend | Runtime API | — | Valid `http`/`https` API base URL (e.g. `http://localhost:5000/api`) | No |

### 3. Bootstrap Initial Admin (optional)

With `MONGODB_URI`, `JWT_SECRET`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` configured in `backend/.env`:

```bash
npm run seed:admin --workspace=backend
```

### 4. Start Local Development Servers

```bash
# Terminal 1 — Backend API (default http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend SPA (default http://localhost:5173)
npm run dev:frontend
```

---

## Available Commands

| Command | Description |
|---|---|
| `npm run dev:backend` | Start Express API in watch mode (`tsx watch src/server.ts`) |
| `npm run dev:frontend` | Start Vite development server |
| `npm run build` | Compile backend TypeScript and build frontend production bundle |
| `npm run lint` | Run ESLint across `backend` and `frontend` |
| `npm run typecheck` | Run TypeScript type-checking across `backend` and `frontend` |
| `npm test` | Run all Vitest suites across workspaces |
| `npm run test:backend` | Run backend unit and integration tests |
| `npm run test:frontend` | Run frontend Vitest unit/component tests |
| `npm run test:unit --workspace=backend` | Run backend unit tests only |
| `npm run test:integration --workspace=backend` | Run backend `MongoMemoryReplSet` integration tests |
| `npm run test:coverage --workspace=backend` | Run backend tests with V8 coverage report |
| `npm run test:e2e` | Run Playwright Chromium E2E tests (`npx playwright install chromium` first) |

### Test Report

Latest verified test & build results across the monorepo (see [Testing & CI Guide](docs/testing.md) for details):

| Check | Scope | Result |
|---|---|---|
| `npm run test:coverage --workspace=backend` | Backend unit + `MongoMemoryReplSet` integration & concurrency | **37 files passed, 185 tests passed** (V8 coverage: **92.79% Stmts**, **85.78% Branch**, **96.25% Funcs**, **93.8% Lines**) |
| `npm run test --workspace=frontend` | Frontend Vitest + React Testing Library (`jsdom`) | **29 files passed, 125 tests passed** |
| `npm run lint` | ESLint (`backend` + `frontend`) | **Passed** |
| `npm run typecheck` | TypeScript (`tsc --noEmit` / `tsc -b --noEmit`) | **Passed** |
| `npm run build` | Production builds (`backend/dist` + `frontend/dist`) | **Passed** |
| `npm run test:e2e` | Playwright Chromium E2E (isolated `MongoMemoryReplSet` + real Vite/Express) | **7 tests passed** (1.1m) |

---

## Security & Operational Highlights

- **Password & Token Security**: Passwords hashed with `bcrypt`; `passwordHash` excluded by default (`select: false`) and stripped from `toJSON`. JWTs use explicit `HS256` verification, and `authenticate` re-queries MongoDB on every protected request to verify user existence and authoritative `role`.
- **Input & HTTP Hardening**: Strict Zod validation on body/params/query, `helmet()`, `express.json({ limit: '16kb' })`, `403` rejection for disallowed CORS origins, escaped-regex search, and rate limiting (`30 req / 15 min`) on `/api/auth/register` and `/api/auth/login`.
- **Transaction & Price Integrity**: Seats, prices, and totals are enforced server-side inside MongoDB transactions; `localStorage` (`evently_auth`) is used on the frontend as an explicit trade-off for cross-origin free-tier SPA hosting (Vercel + Render) rather than same-site `HttpOnly` cookies, with zero `dangerouslySetInnerHTML`/`innerHTML`/`eval` sinks.

---

## Continuous Integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every `push` and `pull_request` to `main`:
1. **`ci` job**: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:unit --workspace=backend`, `npm run test:integration --workspace=backend`, `npm run test --workspace=frontend`, and `npm run build`.
2. **`e2e` job** (`needs: ci`): Installs Playwright Chromium (`--with-deps`) and executes `npm run test:e2e`, uploading traces/reports on failure.

---

## Screenshots

| View | Screenshot |
|---|---|
| **Upcoming Events Discovery** | ![Upcoming Events Discovery](screenshots/01-events-discovery.png) |
| **Event Details & Ticket Booking** | ![Event Details and Booking](screenshots/02-event-details-booking.png) |
| **Booking Confirmed Receipt** | ![Booking Confirmed](screenshots/03-booking-confirmed.png) |
| **My Bookings & Cancellation** | ![My Bookings](screenshots/04-my-bookings.png) |
| **Admin Dashboard & Metrics** | ![Admin Dashboard](screenshots/05-admin-dashboard.png) |
| **Admin Create Event Form** | ![Admin Create Event](screenshots/06-admin-create-event.png) |
| **Sign In Page** | ![Sign In](screenshots/07-login.png) |

---

## Live Deployment (Free Tier)

This is an educational/portfolio deployment on free-tier infrastructure (see [Deployment Guide](docs/deployment.md) for setup details):

- **Frontend (Vercel Hobby)**: https://evently-incubyte-assessment.vercel.app
- **Backend API (Render Free)**: https://evently-incubyte-assessment.onrender.com (`GET /api/health`)
- **Database**: MongoDB Atlas Free (M0 3-node replica set)

### Free-Tier Limitations
- **Render Free**: Spins down after 15 minutes of inactivity (~1 minute cold start on the next request); not recommended by Render for production applications.
- **MongoDB Atlas Free (M0)**: 0.5 GB storage, 500 concurrent connections, 100 ops/sec, and automatic pause after 30 days without connections.
- **Vercel Hobby**: Restricted to personal/non-commercial use.

---

## Project Status

- **Phases 0–13**: Backend API, transactional booking/cancellation, frontend user & admin apps, unit/integration/E2E suites, security/quality hardening, documentation, and free-tier deployment (Render + Vercel + Atlas M0) are complete.

---

## My AI Usage

I used AI tools as development assistants throughout this project. I remained responsible for reviewing the suggestions, making technical decisions, validating the implementation, and understanding the code.

### 1. ChatGPT (OpenAI)

I used ChatGPT across multiple conversations during the development of Evently for:

- Discussing the assessment requirements and breaking the project into manageable phases.
- Planning the backend architecture, API structure, and frontend integration.
- Discussing business rules, validation, authentication, booking, cancellation, and concurrency handling.
- Developing test scenarios and reviewing the TDD implementation approach.
- Planning deployment and troubleshooting deployment-related issues.
- Reviewing implementation reports, identifying potential gaps, and preparing documentation.

The relevant ChatGPT conversations are archived in the [`prompts/ChatGPT/`](prompts/ChatGPT/README.md) directory.

### 2. Google Antigravity

I used Google Antigravity to assist with repository-level development tasks, including:

- Implementing features according to the approved development plans.
- Creating and updating backend and frontend files.
- Writing and running tests.
- Refactoring and resolving implementation issues.
- Updating project documentation and deployment configuration.

The relevant Antigravity conversation records are archived in the [`prompts/`](prompts/README.md) directory.

### 3. My Reflection

AI tools helped me organize the development process, explore implementation approaches, and work through technical problems more efficiently. However, I treated AI-generated suggestions as assistance rather than automatically correct solutions.

I reviewed implementation changes, ran tests, checked API behavior, and validated the deployed application. I also used the project to strengthen my understanding of backend architecture, transactional booking systems, testing practices, and full-stack development.

I take responsibility for the final implementation and can explain the design decisions and functionality of the project.

---

## License

No separate open-source license has been added. Repository usage and distribution are subject to the terms of the Incubyte Software Craftsperson Apprenticeship assessment.
