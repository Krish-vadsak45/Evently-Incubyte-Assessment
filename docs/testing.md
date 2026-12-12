# Evently — Testing & CI Guide

## 1. Testing Strategy

Evently is verified across four complementary automated test layers:

| Layer | Workspace / Location | Runner & Tools | Purpose |
|---|---|---|---|
| **Backend Unit Tests** | `backend/tests/unit/` | Vitest (`node` env) | Validators, money/paise bounds, JWT/password utils, middleware, services (mocked repositories/tx runner), graceful shutdown |
| **Backend Integration & Concurrency** | `backend/tests/integration/` | Vitest + Supertest + `MongoMemoryReplSet` | Real Mongoose models/indexes, transactions, repositories, HTTP routes, concurrent booking/cancellation races, CORS & error pipeline |
| **Frontend Unit & Component Tests** | `frontend/tests/unit/` | Vitest (`jsdom` env) + React Testing Library + `@testing-library/user-event` | API client, JWT/env/formatters, `AuthContext`, route guards, `ErrorBoundary`, `ConfirmModal` focus trap, pages, forms, TanStack Query hooks |
| **End-to-End Browser Tests** | `e2e/` | Playwright (`chromium`) + real Express + real Vite + `MongoMemoryReplSet` | Full unmocked browser workflows for regular users, admins, session persistence, `401`/`403`/`404`/`409` handling, and backend outage state |

---

## 2. Test Isolation & Database Strategy

> **Important:** Automated tests must **never** connect to production or personal MongoDB Atlas clusters. All database, transaction, and E2E tests run exclusively against an isolated in-memory MongoDB replica set (`MongoMemoryReplSet` via `mongodb-memory-server`).

### Why a Replica Set (`MongoMemoryReplSet`)?

Booking creation (`POST /api/events/:id/book`) and booking cancellation (`POST /api/bookings/:id/cancel`) execute inside multi-document ACID transactions (`session.withTransaction(...)`). MongoDB requires a replica set (with WiredTiger) to support multi-document transactions.

- **Backend integration tests** ([backend/tests/helpers/db.ts](../backend/tests/helpers/db.ts)) start a 1-node `MongoMemoryReplSet`, sync Mongoose indexes, and clear collections via `clearTestDatabase()` between tests while preserving indexes.
- Backend integration tests run sequentially (`--fileParallelism=false` in [backend/package.json](../backend/package.json)) with `testTimeout: 30000` and `hookTimeout: 60000` ([backend/vitest.config.ts](../backend/vitest.config.ts)) to avoid replica-set resource contention.

### How Playwright E2E Isolation Works

The E2E suite ([playwright.config.ts](../playwright.config.ts)) runs with `workers: 1` and launches two local `webServer` processes:

1. **Test Backend & Control Server** ([e2e/helpers/testServer.ts](../e2e/helpers/testServer.ts)):
   - Starts an isolated `MongoMemoryReplSet`, syncs indexes, and seeds the deterministic E2E admin account (`E2E_CONFIG.admin`).
   - Serves the real Express app (`createApp(env)`) on `http://127.0.0.1:5051` (`NODE_ENV=test`, `BCRYPT_ROUNDS=4`).
   - Runs a test-only HTTP control server on `http://127.0.0.1:5052` supporting `POST /reset` (clears DB and re-seeds admin before each test via [e2e/fixtures/auth.fixture.ts](../e2e/fixtures/auth.fixture.ts)), `POST /seed-past-event`, and `POST /set-event-date`.
2. **Real Frontend** (Vite dev server):
   - Runs on `http://127.0.0.1:4173` with `VITE_API_BASE_URL=http://127.0.0.1:5051/api`.

---

## 3. Running Tests & Quality Checks

### Full Workspace Commands (from repository root)

| Command | Description |
|---|---|
| `npm run lint` | Runs ESLint across `backend` and `frontend` |
| `npm run typecheck` | Runs `tsc --noEmit` (`backend`) and `tsc -b --noEmit` (`frontend`) |
| `npm run build` | Builds `backend` (`tsc -p tsconfig.build.json`) and `frontend` (`tsc -b && vite build`) |
| `npm test` | Runs Vitest in both `backend` and `frontend` workspaces |
| `npm run test:backend` | Runs all `backend` Vitest unit and integration tests |
| `npm run test:frontend` | Runs all `frontend` Vitest unit/component tests |
| `npm run test:e2e` | Runs Playwright Chromium E2E tests (requires Chromium installed once via `npx playwright install chromium`) |

### Workspace-Specific Commands

| Command | Description |
|---|---|
| `npm run test:unit --workspace=backend` | Runs only backend unit tests (`backend/tests/unit/`) |
| `npm run test:integration --workspace=backend` | Runs only backend integration & concurrency tests (`--fileParallelism=false`) |
| `npm run test:coverage --workspace=backend` | Runs all backend tests with V8 coverage (`text`, `json-summary`, `html`) |

---

## 4. Test Organization

```text
backend/tests/
├── helpers/db.ts                  # MongoMemoryReplSet lifecycle & collection cleanup
├── unit/                          # Pure unit tests (validators, money, jwt, services, errorHandler, server.shutdown)
└── integration/                   # Supertest + MongoMemoryReplSet tests (routes, models, repos, concurrency, lifecycle)

frontend/tests/
├── setup.ts                       # @testing-library/jest-dom & matchMedia/dialog test setup
└── unit/                          # Component, hook, API client, AuthContext, ErrorBoundary, and page tests

e2e/
├── fixtures/auth.fixture.ts       # Per-test DB reset + UI auth helpers
├── helpers/                       # constants.ts, testServer.ts, api.ts, testData.ts
├── smoke.spec.ts                  # Frontend, /api/health, CORS, seeded admin login
├── user-workflow.spec.ts          # Workflow A: register, discover, book, snapshot, cancel, logout/re-login
├── admin-workflow.spec.ts         # Workflow B: admin dashboard, create, edit, add seats, delete, 409 delete guard
└── error-session.spec.ts          # Workflow C: validation, session persistence, 401/403/404/409, past-event & outage
```

---

## 5. Key Verified Test Scenarios

- **Authentication & Authorization**: Bcrypt hashing, `role: 'user'` enforcement on public registration, `409` duplicate email (`UserRepository` E11000), `HS256` JWT validation, DB user revalidation in `authenticate`, `authorize('admin')` (`401`/`403`).
- **Events & Search**: `eventCode` uniqueness, past-date rejection with confirmed bookings (`409`), escaped-regex search, `includePast=true` admin-only gate, deletion blocked (`409`) when confirmed or cancelled bookings exist, admin `add-seats` on upcoming and past events.
- **Booking & Cancellation Concurrency**: `Promise.all` race tests on `MongoMemoryReplSet` verifying 1 remaining seat with 10 simultaneous users yields 1 `201` and 9 `409`s; simultaneous cancellations restore exact seats without double-restoration; safe-integer paise overflow aborts transactions (`400`).
- **API Hardening & Shutdown**: Disallowed CORS origins return `403`, malformed JSON returns `400`, `CastError` returns `400`, graceful shutdown finalization is idempotent with a bounded 10s timeout.
- **Frontend & E2E**: Debounced search, URL query sync, native `<dialog>` focus trapping (`ConfirmModal` & `AddSeatsModal`), `ErrorBoundary` fallback, `401` cache/session clearing, and full Chromium user/admin/error workflows.

---

## 6. Continuous Integration (`.github/workflows/ci.yml`)

GitHub Actions triggers on `push` and `pull_request` targeting `main`:

1. **`ci` (`Build, Lint, Typecheck & Test`)** on `ubuntu-latest` with Node `22`:
   - `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test:unit --workspace=backend` → `npm run test:integration --workspace=backend` → `npm run test --workspace=frontend` → `npm run build`.
2. **`e2e` (`End-to-End Browser Tests (Playwright)`)**, `needs: ci`:
   - `npm ci` → `npx playwright install --with-deps chromium` → `npm run test:e2e`.
   - Uploads `playwright-report/` and `test-results/` artifacts for 7 days if a run fails.

---

## 7. Troubleshooting

- **Playwright executable missing**: Run `npx playwright install chromium` (and on Linux CI/WSL, `npx playwright install --with-deps chromium`).
- **`MongoMemoryReplSet` slow or timing out on first run**: The first run downloads the MongoDB binary into cache. Ensure network access is available for the initial binary download or increase hook timeout only if needed.
- **Port conflicts during E2E (`5051`, `5052`, `4173`)**: Stop any lingering local dev/test processes using ports `5051`, `5052`, or `4173` before running `npm run test:e2e`.
- **Missing environment variables during local dev**: Ensure `backend/.env` and `frontend/.env` are populated (see [README.md](../README.md#environment-configuration)). Automated Vitest and Playwright suites inject their own isolated test environment values and do not require `.env` files.
