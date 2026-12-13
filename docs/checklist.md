# Evently — Development Checklist

## Phase 0 — Repository & Environment Setup
- [x] Inspect fresh repository and local tooling (`Node v22.13.0`, `npm 11.17.0`, `Git 2.47.1`).
- [x] Initialize Git on `main` with configured author and assessment AI co-author trailer.
- [x] Create monorepo layout, `.gitignore`, `.env.example`, `prompts/README.md`, and push initial commit (`7954f33`).

## Phase 1 — Architecture, Database & Initial CI
- [x] Create `feature/phase-1-foundation` branch from `main`.
- [x] Configure TypeScript, Vitest (unit/integration/coverage), ESLint, and Prettier.
- [x] TDD: `env.ts` Zod configuration parser, `AppError` hierarchy, and integer paise `money.ts`.
- [x] TDD: `database.ts` connection lifecycle and `MongoMemoryReplSet` WiredTiger transaction helper.
- [x] TDD: `User`, `Event`, and `Booking` Mongoose models, normalization, paise snapshots, and indexes.
- [x] TDD: `GET /api/health` readiness endpoint and `createApp` / `server.ts` foundation.
- [x] Create `.github/workflows/ci.yml`, `docs/architecture.md`, and `docs/checklist.md`.
- [x] Open PR from `feature/phase-1-foundation` into `main`, verify CI passes, and merge.

## Phase 2 — Authentication & Authorization
- [x] TDD: Password hashing, JWT sign/verify, registration, login, `authenticate`, `authorize('admin')`, admin seed CLI.

## Phase 3 — Event Management & Search
- [x] TDD: Admin event CRUD, unique `eventCode`, upcoming listing + pagination/sort, search/filter, safe deletion policy.

## Phase 4 — Booking Engine & Concurrency
- [x] TDD: Atomic transactional booking, paise price snapshots, past-event & quantity validation, `GET /api/bookings/me`, concurrent booking race tests.

## Phase 5 — Cancellation & Seat Management
- [x] TDD: Ownership & pre-start cancellation rules, exact-once seat restoration, concurrent cancellation tests, admin `add-seats`.

## Phase 6 — Full REST API & Security Hardening
- [x] Auth-scoped rate limiting, CORS `403` enforcement, centralized error middleware (`CastError`, `E11000`, malformed JSON), real duplicate-key & cross-module lifecycle integration tests.

## Phase 7 — Frontend Foundation
- [x] React + Vite + Tailwind + Router + TanStack Query, `vercel.json`, graceful handling when `VITE_API_BASE_URL` is unset, `AuthContext`, protected/admin routes.

## Phase 8 — User-Facing Features
- [x] Landing, debounced event discovery with filters/sort/pagination, event details, booking flow, My Bookings & cancellation modal.

## Phase 9 — Admin Application
- [x] Admin dashboard, event create/edit forms, add-seats modal, safe delete confirmation.

## Phase 10 — Frontend Testing & Full CI
- [x] Vitest + React Testing Library suites; Playwright real-browser E2E workflows (`e2e/`), isolated MongoMemoryReplSet harness, and expanded `.github/workflows/ci.yml` with frontend tests and Chromium E2E job.
  - Run locally: `npx playwright install chromium` (first time), then `npm run test:e2e`.
  - E2E uses an isolated `MongoMemoryReplSet`, Express backend on `127.0.0.1:5051`, test-only control server on `127.0.0.1:5052`, and Vite frontend on `127.0.0.1:4173` (no Atlas/production secrets).

## Phase 11 — Quality & Security Verification
- [x] Read-only security/quality audit, safe-integer monetary/quantity hardening, redundant `Booking` index removal, idempotent graceful shutdown, React `ErrorBoundary`, defensive `user.repository` & `env` tests, and full verification.

## Phase 12 — Documentation & Submission Prep
- [x] Root `README.md`, `docs/architecture.md` (with Mermaid diagrams), `docs/api-documentation.md`, `docs/testing.md`, and `My AI Usage`.
- [ ] Export final AI chat logs to `prompts/` and add optional UI screenshots to `screenshots/` before final submission.

## Phase 13 — Free-Tier Deployment & Final Verification
- [x] Prepare `render.yaml` Blueprint and `docs/deployment.md`, deploy backend to Render Free (`https://evently-incubyte-assessment.onrender.com`), deploy frontend to Vercel Hobby (`https://evently-incubyte-assessment.vercel.app`), verify MongoDB Atlas M0 `/api/health`, CORS, SPA routing, and live frontend-to-backend integration.
- [ ] Run final manual authenticated booking/cancellation smoke test on the deployed site (if not yet executed with your admin account).
