# Phase 6 — API Integration & Backend Hardening

> **Export Note:** Extracted chronologically from the Antigravity session transcript (`a2ac0c40-6d59-456f-beed-d3ebe4d0600f`). Organizational headings below separate original user prompts and visible assistant responses; internal reasoning and raw tool logs are omitted.

## Phase Objective

Harden centralized error handling, map disallowed CORS origins to HTTP 403 `ForbiddenError`, exercise real `E11000` duplicate-key fallbacks, and add cross-module lifecycle integration tests.

---

## Conversation Transcript

### User Prompt (Turn 1)
*Timestamp: 2026-12-11T17:03:37Z*

# Phase 6 — API Integration & Backend Hardening (Planning Only)

**Status:** Planning only — implementation NOT authorized.

**Target branch:** `feature/phase-6-api-integration`

## 1. Prerequisites

Before starting:

- Confirm Phase 5 PR has been merged into `main`.
- Confirm local `main` is synchronized with `origin/main`.
- Confirm the working tree is clean.
- Create `feature/phase-6-api-integration` from the latest `main`.
- Report the current commit SHA.

Do not proceed if Phase 5 has not been merged.

## 2. Objective

Prepare a complete implementation plan for Phase 6 — API Integration & Backend Hardening.

The purpose is to review and harden the completed backend before frontend development begins in Phase 7.

## 3. Mandatory Areas to Inspect

### A. Centralized Error Handling

Inspect:
- `backend/src/middleware/errorHandler.ts`
- Existing application error classes.
- CORS configuration and rejection behavior.
- Error-handler unit and integration tests.

Known deferred issue:

CORS origin rejection currently maps to HTTP 500. Plan the correct mapping to HTTP 403 with a stable error response.

Do not accidentally classify unrelated errors as CORS errors.

### B. Duplicate-Key Error Handling

Inspect `backend/src/repositories/event.repository.ts`.

Previously identified uncovered E11000 fallback branches:

- Around lines 153–155.
- Around lines 202–204.

Verify the current implementation and design tests that genuinely exercise these fallback branches.

Do not change correct repository behavior merely to increase coverage.

### C. API Integration Audit

Review all existing endpoints:

**Authentication**
- Registration
- Login
- Authentication middleware
- Admin authorization

**Events**
- Create
- Get by ID
- List
- Search
- Update
- Delete
- Add seats

**Bookings**
- Create booking
- List current user's bookings
- Cancel booking

Check route ordering, middleware ordering, validation, response envelopes, status codes, ownership enforcement, and error propagation.

### D. Transaction and Concurrency Regression

Review existing transaction and concurrency guarantees:

- Atomic seat reservation.
- Booking transaction rollback.
- Atomic cancellation.
- Exactly-once seat restoration.
- Atomic admin seat increments.
- Immutable booking price snapshots.
- Concurrent requests against the same event.

Do not redesign these mechanisms without identifying a concrete defect.

### E. Integration Test Coverage

Inspect the current test suite and identify missing high-value cross-module tests.

Prefer genuine HTTP integration tests using Supertest and MongoMemoryReplSet where appropriate.

Avoid redundant tests that merely repeat existing unit-test coverage.

## 4. Required Planning Report

Provide:

1. Current backend architecture summary.
2. Complete endpoint audit.
3. Confirmed defects and risks.
4. CORS correction design.
5. E11000 fallback test design.
6. Proposed additional integration tests.
7. File-by-file implementation plan.
8. Proposed RED → GREEN → REFACTOR cycle breakdown.
9. Regression and verification commands.
10. Any ambiguities requiring my decision.

Separate confirmed defects from optional improvements.

## 5. Strict Scope Boundaries

Phase 6 is backend API integration and hardening.

Do not:
- Start frontend implementation.
- Introduce unnecessary dependencies.
- Rewrite working booking or cancellation logic.
- Add unrelated features.
- Change API contracts without justification.
- Perform broad refactoring without identifying a concrete benefit.

## 6. Strict Stop Conditions

This task is planning only.

- Do not modify source files.
- Do not write tests.
- Do not commit or push.
- Do not create a PR.
- Do not merge anything.
- Do not begin implementation.

Return the complete read-only planning report and await my explicit approval.

### User Prompt (Turn 2)
*Timestamp: 2026-12-11T17:03:59Z*

# Phase 6 — API Integration & Backend Hardening (Planning Only)

**Status:** Planning only — implementation NOT authorized.

**Target branch:** `feature/phase-6-api-integration`

## 1. Prerequisites

Before starting:

- Confirm Phase 5 PR has been merged into `main`.
- Confirm local `main` is synchronized with `origin/main`.
- Confirm the working tree is clean.
- Create `feature/phase-6-api-integration` from the latest `main`.
- Report the current commit SHA.

Do not proceed if Phase 5 has not been merged.

## 2. Objective

Prepare a complete implementation plan for Phase 6 — API Integration & Backend Hardening.

The purpose is to review and harden the completed backend before frontend development begins in Phase 7.

## 3. Mandatory Areas to Inspect

### A. Centralized Error Handling

Inspect:
- `backend/src/middleware/errorHandler.ts`
- Existing application error classes.
- CORS configuration and rejection behavior.
- Error-handler unit and integration tests.

Known deferred issue:

CORS origin rejection currently maps to HTTP 500. Plan the correct mapping to HTTP 403 with a stable error response.

Do not accidentally classify unrelated errors as CORS errors.

### B. Duplicate-Key Error Handling

Inspect `backend/src/repositories/event.repository.ts`.

Previously identified uncovered E11000 fallback branches:

- Around lines 153–155.
- Around lines 202–204.

Verify the current implementation and design tests that genuinely exercise these fallback branches.

Do not change correct repository behavior merely to increase coverage.

### C. API Integration Audit

Review all existing endpoints:

**Authentication**
- Registration
- Login
- Authentication middleware
- Admin authorization

**Events**
- Create
- Get by ID
- List
- Search
- Update
- Delete
- Add seats

**Bookings**
- Create booking
- List current user's bookings
- Cancel booking

Check route ordering, middleware ordering, validation, response envelopes, status codes, ownership enforcement, and error propagation.

### D. Transaction and Concurrency Regression

Review existing transaction and concurrency guarantees:

- Atomic seat reservation.
- Booking transaction rollback.
- Atomic cancellation.
- Exactly-once seat restoration.
- Atomic admin seat increments.
- Immutable booking price snapshots.
- Concurrent requests against the same event.

Do not redesign these mechanisms without identifying a concrete defect.

### E. Integration Test Coverage

Inspect the current test suite and identify missing high-value cross-module tests.

Prefer genuine HTTP integration tests using Supertest and MongoMemoryReplSet where appropriate.

Avoid redundant tests that merely repeat existing unit-test coverage.

## 4. Required Planning Report

Provide:

1. Current backend architecture summary.
2. Complete endpoint audit.
3. Confirmed defects and risks.
4. CORS correction design.
5. E11000 fallback test design.
6. Proposed additional integration tests.
7. File-by-file implementation plan.
8. Proposed RED → GREEN → REFACTOR cycle breakdown.
9. Regression and verification commands.
10. Any ambiguities requiring my decision.

Separate confirmed defects from optional improvements.

## 5. Strict Scope Boundaries

Phase 6 is backend API integration and hardening.

Do not:
- Start frontend implementation.
- Introduce unnecessary dependencies.
- Rewrite working booking or cancellation logic.
- Add unrelated features.
- Change API contracts without justification.
- Perform broad refactoring without identifying a concrete benefit.

## 6. Strict Stop Conditions

This task is planning only.

- Do not modify source files.
- Do not write tests.
- Do not commit or push.
- Do not create a PR.
- Do not merge anything.
- Do not begin implementation.

Return the complete read-only planning report and await my explicit approval.

### Antigravity Response

Phase 5 PR #5 is merged into `main`, local `main` is synchronized with `origin/main` at commit `0bce5455c6146988ecf0cca014236be02813e6e7`, the working tree is clean, and local branch `feature/phase-6-api-integration` has been created from `0bce5455c6146988ecf0cca014236be02813e6e7` (no files modified, no commits or pushes made).

---

# Phase 6 — API Integration & Backend Hardening Plan

## 1. Current Backend Architecture Summary
- **Layered structure**: `routes` (Express 5 routers + middleware wiring) → `controllers` (thin HTTP adapters) → `services` (business rules + `ITransactionRunner`) → `repositories` (`IUserRepository`, `IEventRepository`, `IBookingRepository` over Mongoose) → `models` (`User`, `Event`, `Booking`).
- **App factory**: `createApp(env)` in [app.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/app.ts) configures `trust proxy`, `helmet()`, `cors(...)`, `express.json({ limit: '16kb' })`, mounts `/api/health`, `/api/auth`, `/api/events` (booking + event routers), `/api/bookings`, a 404 catch-all, and `createErrorHandler(env)`.
- **Validation & Auth**:
  - [validateRequest.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/middleware/validateRequest.ts) parses `req.body` (assigns parsed data), `req.params` (assigns `req.validatedParams`), and `req.query` (assigns `req.validatedQuery` without mutating Express 5's read-only `req.query`).
  - [auth.middleware.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/middleware/auth.middleware.ts) extracts Bearer JWTs, verifies signatures, confirms user existence in MongoDB, and attaches authoritative `{ id, name, email, role }` to `req.user`. `authorize(...allowedRoles)` enforces RBAC (`401` if unauthenticated, `403` if role disallowed).
- **Monetary & Concurrency Model**: Integer paise (`ticketPricePaise`, `ticketPriceAtBookingPaise`, `totalPricePaise`), atomic `$inc` conditional updates (`reserveSeats`, `restoreSeats`, `addSeats`), conditional `cancelConfirmedBooking`, and `MongooseTransactionRunner` using `session.withTransaction()` on `MongoMemoryReplSet` in tests.

---

## 2. Complete Endpoint Audit

| Group | Endpoint | Middleware Chain | Auth / Ownership | Status Codes | Notes |
|---|---|---|---|---|---|
| **Health** | `GET /api/health` | None | Public | `200`, `503` | Exposes only `{ status, database }`, no secrets. |
| **Auth** | `POST /api/auth/register` | `authRateLimiter`, `validateBody(registerSchema)` | Public (`role` forced to `'user'`) | `201`, `400`, `409`, `429` | Strips untrusted `role`; `passwordHash` excluded. |
| **Auth** | `POST /api/auth/login` | `authRateLimiter`, `validateBody(loginSchema)` | Public | `200`, `400`, `401`, `429` | Generic invalid-credentials response. |
| **Events** | `GET /api/events` | `validateQuery(listEventsQuerySchema)` | Public (upcoming UTC only) | `200`, `400` | Paginated + sorted. |
| **Events** | `GET /api/events/search` | `validateQuery(searchEventsQuerySchema)`, `requireAdminIfIncludePast` | Public unless `includePast=true` (Admin only) | `200`, `400`, `401`, `403` | Placed before `GET /:id`; regex escaped. |
| **Events** | `GET /api/events/:id` | `validateParams(eventIdParamSchema)` | Public | `200`, `400`, `404` | Validated ObjectId param. |
| **Events** | `POST /api/events` | `authenticate`, `requireAdmin`, `validateBody(createEventSchema)` | Admin only | `201`, `400`, `401`, `403`, `409` | Unique `eventCode`, paise conversion. |
| **Events** | `PUT /api/events/:id` | `authenticate`, `requireAdmin`, `validateParams`, `validateBody(updateEventSchema)` | Admin only | `200`, `400`, `401`, `403`, `404`, `409` | Preserves booking snapshots; blocks past-date if confirmed bookings exist. |
| **Events** | `DELETE /api/events/:id` | `authenticate`, `requireAdmin`, `validateParams` | Admin only | `200`, `400`, `401`, `403`, `404`, `409` | Blocked when confirmed or cancelled bookings exist. |
| **Events** | `POST /api/events/:id/add-seats` | `authenticate`, `requireAdmin`, `validateParams`, `validateBody(addSeatsSchema)` | Admin only | `200`, `400`, `401`, `403`, `404` | Atomic `$inc`; Option A permits past events. |
| **Bookings** | `POST /api/events/:id/book` | `authenticate`, `validateParams`, `validateBody(bookTicketsSchema)` | Authenticated (`req.user.id`) | `201`, `400`, `401`, `404`, `409` | Mounted before `createEventRouter` on `/api/events`. |
| **Bookings** | `GET /api/bookings/me` | `authenticate`, `validateQuery(listMyBookingsQuerySchema)` | Authenticated (`req.user.id`) | `200`, `400`, `401` | Mounted before `/:id/cancel`; scoped to `req.user.id`. |
| **Bookings** | `POST /api/bookings/:id/cancel` | `authenticate`, `validateParams(bookingIdParamSchema)` | Authenticated owner only | `200`, `400`, `401`, `403`, `404`, `409` | Atomic status transition + exact-once seat restoration in transaction. |

All route orderings, middleware orderings, response envelopes (`{ success: true, data }` / `{ success: false, error: { code, message, details? } }`), ownership checks, and transaction/concurrency mechanisms are sound and require **no** redesign.

---

## 3. Confirmed Defects and Risks vs. Optional Improvements

### Confirmed Defects / Coverage Gaps
1. **CORS rejection returns HTTP 500 instead of 403** ([app.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/app.ts#L25-L31)):
   - `cors` `origin` callback passes `new Error('Origin not allowed by CORS')`. Because it is a plain `Error`, `createErrorHandler` treats it as an unhandled error and returns `500 INTERNAL_SERVER_ERROR` (and logs to `console.error` outside production).
2. **Uncovered `E11000` fallback branches in `MongooseEventRepository`** ([event.repository.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/repositories/event.repository.ts#L170-L175), [event.repository.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/repositories/event.repository.ts#L223-L228)):
   - Note: Line numbers shifted from Phase 3 (`153–155`, `202–204`) to **`170–175`** (`create`) and **`223–228`** (`updateById`) after Phase 4/5 additions. Because `EventService` pre-checks `findByEventCode`, the repository's `E11000 → ConflictError` fallback is never hit by service/route tests.
3. **Incomplete unit/integration coverage of `errorHandler` & HTTP pipeline edges**:
   - [errorHandler.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/unit/errorHandler.test.ts) only tests `CastError`, `11000`, and `ValidationError` — it does not test `AppError` (with/without `details`), `isMalformedJsonError`, or the `500` fallback.
   - No HTTP integration test covers CORS rejection (`403`), CORS allowed origins, `404` unknown routes, malformed JSON body (`400`), or a full cross-module end-to-end lifecycle across auth → event → booking → price update snapshot immutability → cancellation → add-seats → delete protection.

### Optional Improvements (Not Confirmed Defects)
1. **Global API rate limiter**: `auth.routes.ts` already rate-limits `/register` and `/login`, while `/api/events` and `/api/bookings` do not have a general IP rate limiter.
2. **Defense-in-depth NoSQL / prototype-key sanitization middleware**: Mentioned in [checklist.md](file:///d:/Full-stack/Evently_Incubyte_Assessment/docs/checklist.md#L31). Zod already strips unknown keys and enforces primitive types on all validated inputs, and regex filters use `escapeRegex`, so this is strictly defense-in-depth rather than a confirmed vulnerability.

---

## 4. CORS Correction Design
In [app.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/app.ts#L25-L31):
- Import `ForbiddenError` from `./errors/AppError.js`.
- Replace `callback(new Error('Origin not allowed by CORS'))` with `callback(new ForbiddenError('Origin not allowed by CORS'))`.
- Why this is safe: `ForbiddenError extends AppError` (`statusCode = 403`, `code = 'FORBIDDEN'`). [errorHandler.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/middleware/errorHandler.ts#L13-L23) handles `err instanceof AppError` directly and returns:
  ```json
  {
    "success": false,
    "error": {
      "code": "FORBIDDEN",
      "message": "Origin not allowed by CORS"
    }
  }
  ```
- Unrelated `Error` instances remain unaffected and continue to map to `500 INTERNAL_SERVER_ERROR`. No changes to `errorHandler.ts` are needed for CORS classification.

---

## 5. E11000 Fallback Test Design
In a dedicated repository integration test file (e.g. `backend/tests/integration/event.repository.test.ts`) using `MongoMemoryReplSet`:
- **`create` E11000 fallback (lines 170–175)**:
  1. Create an event with `eventCode: 'EVT-DUP-1'`.
  2. Call `eventRepo.create(...)` directly (bypassing `EventService.findByEventCode`) with the same `eventCode: 'EVT-DUP-1'`.
  3. Assert it rejects with `ConflictError` (`statusCode: 409`, message `'An event with this eventCode already exists'`).
- **`updateById` E11000 fallback (lines 223–228)**:
  1. Create two events (`'EVT-DUP-A'` and `'EVT-DUP-B'`).
  2. Call `eventRepo.updateById(eventB.id, { eventCode: 'EVT-DUP-A' })` directly.
  3. Assert it rejects with `ConflictError` (`statusCode: 409`, message `'An event with this eventCode already exists'`).
- This genuinely triggers MongoDB's unique index `E11000` error without mocking Mongoose or changing repository behavior.

---

## 6. Proposed Additional Integration & Unit Tests
1. **`backend/tests/unit/errorHandler.test.ts` (extend)**:
   - `AppError` (including `ForbiddenError` and `BadRequestError` with `details`) returns exact `statusCode`, `code`, `message`, and optional `details`.
   - Malformed JSON `SyntaxError` with `status: 400` returns `400 BAD_REQUEST` (`Malformed JSON request body`).
   - Generic `Error` returns `500 INTERNAL_SERVER_ERROR` without leaking internal error details.
2. **`backend/tests/integration/event.repository.test.ts` (new)**:
   - Real MongoDB `E11000` duplicate `eventCode` tests for `MongooseEventRepository.create` and `MongooseEventRepository.updateById`.
3. **`backend/tests/integration/api.hardening.test.ts` (new, Supertest + `MongoMemoryReplSet`)**:
   - **CORS**: Allowed `Origin` succeeds with `Access-Control-Allow-Origin`; disallowed `Origin` returns `403 FORBIDDEN` (`Origin not allowed by CORS`) for both standard requests and `OPTIONS` preflight; missing `Origin` (server-to-server/curl) succeeds.
   - **Error pipeline**: Malformed JSON body returns `400 BAD_REQUEST`; unknown route `/api/unknown` returns `404 NOT_FOUND`.
   - **Cross-module end-to-end lifecycle**:
     Admin creates event (`201`) → User registers & logs in (`201`/`200`) → User books tickets (`201`, seats decremented, paise snapshot saved) → Admin updates event price (`200`) → User `GET /api/bookings/me` confirms historical `ticketPriceAtBookingPaise` and `totalPricePaise` are unchanged → User cancels booking (`200`, seats restored, `cancelledAt` set) → Admin adds seats (`200`) → Admin attempts delete (`409` blocked because cancelled booking references event) → Admin creates & deletes a separate unbooked event (`200`).

---

## 7. File-by-File Implementation Plan
- **Modify**:
  - `backend/src/app.ts` — Use `ForbiddenError('Origin not allowed by CORS')` in CORS `origin` callback.
  - `backend/tests/unit/errorHandler.test.ts` — Add `AppError`, malformed JSON, and `500` fallback unit tests.
  - `docs/checklist.md` — Update Phase 6 checklist items upon completion.
- **Create**:
  - `backend/tests/integration/event.repository.test.ts` — Real MongoDB `E11000` fallback tests.
  - `backend/tests/integration/api.hardening.test.ts` — CORS, error-pipeline, and cross-module end-to-end Supertest integration tests.
- *(Only if approved under Section 10)*: Optional general rate limiter / lightweight body sanitizer in `backend/src/app.ts` or `backend/src/middleware/`.

---

## 8. Proposed RED → GREEN → REFACTOR Cycle Breakdown

### Cycle 1 — Error Handler & CORS 403 Hardening
1. **RED**: Add unit tests in `errorHandler.test.ts` and CORS/error-pipeline tests in `api.hardening.test.ts`; verify CORS disallowed origin fails with `500` instead of `403`.
2. **GREEN**: Update `backend/src/app.ts` to pass `new ForbiddenError('Origin not allowed by CORS')`; verify all tests pass.
3. **REFACTOR**: Review `app.ts` and `errorHandler.ts` for clarity and consistency; re-run tests.

### Cycle 2 — Repository `E11000` Coverage & Cross-Module End-to-End Integration
1. **RED / Verify**: Write `event.repository.test.ts` (`E11000` fallback tests) and cross-module lifecycle integration test in `api.hardening.test.ts`; verify all assertions against `MongoMemoryReplSet`.
2. **REFACTOR**: Clean up any test fixture duplication while keeping suites isolated; update `docs/checklist.md`.

---

## 9. Regression and Verification Commands
Run after implementation:
- `npm run test:unit --workspace=backend`
- `npm run test:integration --workspace=backend`
- `npm run test:coverage --workspace=backend`
- `npm run typecheck --workspace=backend`
- `npm run lint --workspace=backend`
- `npm run build --workspace=backend`

---

## 10. Ambiguities Requiring Your Decision
1. **Optional general API rate limiter**: `auth.routes.ts` already applies `authRateLimiter` to `/register` and `/login`. Should we also add a general IP rate limiter on `/api/*` (or `/api/events` & `/api/bookings`), or keep rate limiting scoped to auth endpoints?
2. **Optional recursive NoSQL input sanitization middleware**: [checklist.md](file:///d:/Full-stack/Evently_Incubyte_Assessment/docs/checklist.md#L31) mentions "recursive NoSQL input sanitization". Since Zod already strips unknown keys and enforces types on all validated inputs, should we add a lightweight zero-dependency recursive sanitizer middleware for `req.body` as defense-in-depth, or treat Zod + `escapeRegex` + Mongoose as sufficient?

Awaiting your approval and decisions on Section 10 before starting Cycle 1.

### User Prompt (Turn 3)
*Timestamp: 2026-12-11T17:06:23Z*

# Phase 6 — Cycle 1: Error Handler & CORS 403 Hardening

**Status:** Implementation authorized  
**Branch:** `feature/phase-6-api-integration`

## Approved decisions

1. Do not add a general API rate limiter.
2. Do not add recursive NoSQL sanitization middleware.
3. Keep rate limiting scoped to authentication endpoints.
4. Use existing Zod validation, escaped regex filters, and Mongoose protections.
5. Correct CORS rejection to HTTP 403 using `ForbiddenError`.

## Scope

Implement Cycle 1 only.

### 1. Centralized Error Handler Tests

Modify:

`backend/tests/unit/errorHandler.test.ts`

Add tests for:

- `AppError` with its correct status code, error code, and message.
- `ForbiddenError` returns 403.
- `BadRequestError` preserves optional validation details.
- Malformed JSON returns 400 BAD_REQUEST.
- Generic Error returns 500 INTERNAL_SERVER_ERROR.
- Internal exception messages are not leaked in production responses.
- Existing CastError, duplicate-key, and ValidationError behavior remains unchanged.

### 2. CORS Correction

Modify:

`backend/src/app.ts`

Replace the plain CORS rejection Error with:

`ForbiddenError('Origin not allowed by CORS')`

Import the existing ForbiddenError implementation.

Do not unnecessarily modify the centralized error handler if its existing AppError handling already produces the correct response.

### 3. HTTP Integration Tests

Create or extend:

`backend/tests/integration/api.hardening.test.ts`

Use Supertest and the existing application factory.

Test:

- Allowed Origin.
- Disallowed Origin returns 403.
- Missing Origin succeeds.
- OPTIONS preflight for allowed and disallowed origins.
- Malformed JSON returns 400.
- Unknown route returns 404.

Ensure tests use the actual CORS middleware and actual HTTP pipeline, not mocked CORS callbacks.

### 4. TDD

Follow RED → GREEN → REFACTOR.

RED:
Demonstrate that the disallowed-origin request currently returns 500.

GREEN:
Implement the ForbiddenError correction and pass the tests.

REFACTOR:
Verify error response consistency, production error-message protection, and middleware behavior.

### 5. Verification

Run:

- `npm run test:unit --workspace=backend`
- `npm run test:integration --workspace=backend`
- `npm run typecheck --workspace=backend`
- `npm run lint --workspace=backend`
- `npm run build --workspace=backend`

### 6. Git and Stop Conditions

- Work only on `feature/phase-6-api-integration`.
- Commit:

`fix(api): map CORS rejections to forbidden responses`

- Push the branch.
- Report changed files, RED/GREEN/REFACTOR results, test counts, verification, commit SHA, and working-tree status.

Do not start Cycle 2.
Do not create or merge a PR.
Do not modify unrelated files or add the optional rate limiter/sanitizer.

Stop and await explicit approval.

### Antigravity Response

Running Cycle 1 tests (`errorHandler.test.ts` and `api.hardening.test.ts`) to capture the RED failure before applying the CORS fix.

#### Antigravity Update

Applied the `ForbiddenError` fix in [app.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/app.ts); waiting for Cycle 1 tests to finish to verify GREEN.

#### Antigravity Update

Running the full backend verification suite (`test:unit`, `test:integration`, `typecheck`, `lint`, and `build`); waiting for completion.

#### Antigravity Update

**Phase 6 — Cycle 1: Error Handler & CORS 403 Hardening** is complete on `feature/phase-6-api-integration`.

### 1. Files Created / Modified
- [app.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/app.ts): Updated the CORS `origin` callback to pass `new ForbiddenError('Origin not allowed by CORS')` instead of a plain `Error`.
- [errorHandler.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/unit/errorHandler.test.ts): Added unit tests for `AppError`, `ForbiddenError` (`403`), `BadRequestError` validation `details`, malformed JSON `SyntaxError` (`400`), and generic `Error` (`500` without leaking internal messages or logging in production).
- [api.hardening.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/integration/api.hardening.test.ts): Added Supertest integration tests against the real `createApp` middleware pipeline for allowed `Origin`, disallowed `Origin` (`403`), missing `Origin`, `OPTIONS` preflight (`204` allowed / `403` disallowed), malformed JSON (`400`), and unknown routes (`404`).

### 2. TDD Cycle Results (RED → GREEN → REFACTOR)
- **RED**: `npx --workspace=backend vitest run tests/unit/errorHandler.test.ts tests/integration/api.hardening.test.ts` → `errorHandler.test.ts` passed (6/6), while `api.hardening.test.ts` failed the 2 disallowed-origin tests (`expected 500 to be 403`).
- **GREEN**: After switching `app.ts` to `ForbiddenError`, both test files passed (`2 files passed, 12 tests passed`).
- **REFACTOR**: Verified `createErrorHandler` handles `AppError` consistently without modification and production responses do not leak internal error details.

### 3. Full Verification Results
- `npm run test:unit --workspace=backend`: **19 files passed, 102 tests passed**
- `npm run test:integration --workspace=backend`: **14 files passed, 63 tests passed**
- `npm run typecheck --workspace=backend`: **passed** (`tsc --noEmit`)
- `npm run lint --workspace=backend`: **passed** (`eslint src tests`)
- `npm run build --workspace=backend`: **passed** (`tsc -p tsconfig.build.json`)

### 4. Git & Push Status
- **Commit**: `a91b7f3f20bb49321da6df5bf27bfaf2d4d1f51c` (`fix(api): map CORS rejections to forbidden responses`) with `Co-authored-by: Google Antigravity <AI@users.noreply.github.com>`.
- **Push**: `* [new branch] feature/phase-6-api-integration -> feature/phase-6-api-integration`.
- **Working tree**: `nothing to commit, working tree clean`.

Stopping here without starting Cycle 2 or creating a PR, and awaiting your approval.

### User Prompt (Turn 4)
*Timestamp: 2026-12-11T17:14:04Z*

# Phase 6 — Cycle 2 Implementation: E11000 Duplicate-Key Handling & Cross-Module Lifecycle Tests

## 1. Project Context

Repository: `Evently-Incubyte-Assessment`

Working branch: `feature/phase-6-api-integration`

Expected starting commit:
`a91b7f3f20bb49321da6df5bf27bfaf2d4d1f51c`

Phase 6 Cycle 1 is complete and approved. Phase 5 is merged into `main` at:
`0bce5455c6146988ecf0cca014236be02813e6e7`

**Before doing anything, verify:**
- Current branch is `feature/phase-6-api-integration`.
- HEAD is the Cycle 1 commit above, or a descendant containing it.
- Working tree is clean.
- Phase 5 merge is present in branch history.

If any prerequisite fails, STOP and report it. Do not reset, rebase, or overwrite user work.

## 2. Objective

Implement and test the remaining approved Phase 6 Cycle 2 scope:

1. Exercise the actual MongoDB E11000 duplicate-key fallback paths in the event repository.
2. Add cross-module HTTP integration tests for the complete event and booking lifecycle.
3. Preserve existing API contracts, business rules, and transaction behavior.

Use strict TDD: RED → GREEN → REFACTOR.

## 3. Task A — Real E11000 Duplicate-Key Tests

Inspect:
- `backend/src/repositories/event.repository.ts`
- `backend/tests/integration/`
- Event model and its unique indexes
- Existing event repository tests and database test helpers.

Identify the existing E11000 handling in:
- `MongooseEventRepository.create(...)`
- `MongooseEventRepository.updateById(...)` (or the current equivalent update method).

Add integration tests using the existing MongoMemoryReplSet / real MongoDB integration setup.

Do not mock MongoDB duplicate-key errors. Trigger the actual unique index violation.

### Test A1 — Duplicate event creation

1. Create an event with a unique `eventCode`.
2. Directly call the event repository to create another event with the same `eventCode`.
3. Assert the repository throws the application's `ConflictError`.
4. Assert the error is mapped to HTTP conflict semantics (`409` / `CONFLICT`) at the application error level.

### Test A2 — Duplicate event-code update

1. Create two events with different unique event codes.
2. Attempt to update event B with event A's `eventCode`.
3. Assert the repository throws `ConflictError`.
4. Confirm both persisted records retain their original event codes after the failed update.

Important:
- Call the repository directly so service-level prechecks cannot intercept the duplicate.
- Use the real unique index.
- Keep tests isolated and deterministic.
- Do not weaken or remove unique indexes.
- Do not change the existing duplicate-key behavior unless a genuine defect is demonstrated.

## 4. Task B — Cross-Module Lifecycle Integration Tests

Create a focused integration test file, preferably:

`backend/tests/integration/event-booking.lifecycle.test.ts`

Use:
- The real `createApp` application.
- Supertest HTTP requests.
- MongoMemoryReplSet / real transaction support.
- Real authentication and database persistence.
- Existing test utilities and patterns.

Avoid mocking controllers, services, repositories, or transaction behavior.

Cover the following lifecycle.

### Test B1 — Registration, event creation, booking, cancellation, and seat restoration

1. Register a regular user through the actual registration endpoint.
2. Obtain the JWT from the response.
3. Authenticate an admin using the established admin bootstrap/test setup.
4. Admin creates an event with a known ticket price and seat count.
5. User books a known number of tickets.
6. Verify:
   - HTTP status and response envelope.
   - Booking is persisted and belongs to the authenticated user.
   - Booking price snapshot and total are correct in paise and INR.
   - Event seats are decremented exactly once.
7. User cancels the booking.
8. Verify:
   - Cancellation succeeds.
   - Booking status becomes `cancelled`.
   - `cancelledAt` is populated.
   - Event seats are restored by the exact ticket quantity.
9. Verify the user's booking history reflects the cancelled booking.

### Test B2 — Historical booking price snapshot remains immutable after event price update

1. Create an event at a known ticket price.
2. Create a booking at that price.
3. Update the event ticket price through the actual admin API.
4. Verify:
   - Event reflects the new ticket price.
   - Existing booking retains its original `ticketPriceAtBookingPaise` and `totalPricePaise`.
   - INR serialization also reflects the original booking price.
5. Do not change the existing price snapshot business rule.

### Test B3 — Event deletion guard after booking lifecycle

1. Create an event and book tickets.
2. Cancel the booking.
3. Attempt to delete the event through the admin API.
4. Assert deletion is rejected with the existing conflict response because a cancelled booking still references the event.
5. Verify the event remains persisted.

This test must establish that the deletion guard considers cancelled bookings, not only confirmed bookings.

## 5. TDD Requirements

For each test group:

### RED
- Add the tests first.
- Run the targeted tests.
- Capture the actual failure output.
- Confirm failures are due to missing coverage or a genuine implementation defect, not invalid test setup.

### GREEN
- Make the smallest implementation change needed, only if a genuine defect is found.
- Prefer tests-only changes if the existing implementation is already correct.
- Re-run targeted tests.

### REFACTOR
- Remove duplication and improve test readability without changing behavior.
- Re-run all relevant tests.

Do not manufacture a failing test by changing production behavior unnecessarily.

## 6. Scope Restrictions

Do NOT:
- Add a global API rate limiter.
- Add recursive NoSQL sanitization middleware.
- Change event, booking, cancellation, or authorization business rules.
- Change booking price snapshot behavior.
- Change transaction architecture.
- Add unrelated endpoints or features.
- Refactor unrelated modules.
- Modify frontend code.
- Start another Phase 6 cycle.
- Create a PR or merge anything.

If you discover an issue outside this cycle, document it separately and ask before changing it.

## 7. Verification

Run and report:

- Targeted E11000 repository integration tests.
- Targeted lifecycle integration tests.
- `npm run test:unit --workspace=backend`
- `npm run test:integration --workspace=backend`
- `npm run typecheck --workspace=backend`
- `npm run lint --workspace=backend`
- `npm run build --workspace=backend`

Report exact test file counts and test totals.

## 8. Git and Delivery

If all verification passes:

1. Review the final diff for scope and accidental changes.
2. Commit with:

`test(api): cover duplicate keys and event booking lifecycle`

3. Push to:

`feature/phase-6-api-integration`

4. Confirm the working tree is clean.
5. Report:
   - Files created/modified.
   - RED → GREEN → REFACTOR evidence.
   - E11000 behavior tested.
   - Lifecycle scenarios and assertions.
   - Full verification results.
   - Commit SHA and push status.
   - Any remaining risks or uncovered cases.

## 9. Mandatory Stop Point

**Stop immediately after Cycle 2 is complete and pushed.**

Do not create a PR, merge, or begin any further Phase 6 work.

Wait for my review and explicit approval.

### Antigravity Response

Running Cycle 2 integration tests (`event.repository.test.ts` and `event-booking.lifecycle.test.ts`); waiting for completion.

#### Antigravity Update

Re-running targeted Cycle 2 integration tests (`event.repository.test.ts` and `event-booking.lifecycle.test.ts`).

#### Antigravity Update

Running the full backend verification suite (`test:unit`, `test:integration`, `typecheck`, `lint`, and `build`); waiting for completion.

#### Antigravity Update

**Phase 6 — Cycle 2: E11000 Duplicate-Key Handling & Cross-Module Lifecycle Tests** is complete on `feature/phase-6-api-integration`.

### 1. Files Created / Modified
- [event.repository.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/integration/event.repository.test.ts): Added MongoMemoryReplSet integration tests directly calling `MongooseEventRepository.create` and `MongooseEventRepository.updateById` to trigger real MongoDB `E11000` unique index violations.
- [event-booking.lifecycle.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/integration/event-booking.lifecycle.test.ts): Added cross-module Supertest + MongoMemoryReplSet lifecycle integration tests using `createApp`, `seedInitialAdmin`, and real HTTP endpoints.
- No production source files were modified; existing business rules, transaction behavior, and API contracts remain unchanged.

### 2. TDD Evidence (RED → GREEN → REFACTOR)
- **Initial run (`task-1045`)**: `npx --workspace=backend vitest run tests/integration/event.repository.test.ts tests/integration/event-booking.lifecycle.test.ts --fileParallelism=false` → **2 files failed, 2 failed, 3 passed (5)** due to two test fixture mismatches:
  - Test A2 used invalid Mongoose `category: 'music'` (failed schema validation before hitting `E11000`).
  - Test B3 asserted `"Cannot delete an event with existing bookings"` instead of the existing service error message `"Cannot delete event with existing booking history"`.
- **Corrected run (`task-1055`)**: After fixing the test category to `'concert'` and aligning Test B3's expected message with the existing `EventService` contract, both suites passed (**2 files passed, 5 tests passed**) with zero production changes required.

### 3. Scenarios Covered
- **E11000 Duplicate-Key Behavior ([event.repository.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/integration/event.repository.test.ts))**:
  - **Test A1**: Creating a duplicate `eventCode` directly via `MongooseEventRepository.create` triggers MongoDB `E11000` and throws `ConflictError` (`statusCode: 409`, `code: 'CONFLICT'`, message `'An event with this eventCode already exists'`).
  - **Test A2**: Updating `eventB` with `eventA`'s `eventCode` directly via `MongooseEventRepository.updateById` triggers MongoDB `E11000`, throws `ConflictError` (`409` / `'CONFLICT'`), and preserves both events' original `eventCode`s in MongoDB.
- **Cross-Module Lifecycle ([event-booking.lifecycle.test.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/tests/integration/event-booking.lifecycle.test.ts))**:
  - **Test B1**: User registration (`POST /api/auth/register`) → Admin bootstrap + login (`POST /api/auth/login`) → Event creation (`POST /api/events`) → Ticket booking (`POST /api/events/:id/book`, verifying paise/INR totals & seat decrement) → Cancellation (`POST /api/bookings/:id/cancel`, verifying `status: 'cancelled'`, `cancelledAt`, and exact seat restoration) → Booking history (`GET /api/bookings/me`).
  - **Test B2**: Admin updates event `ticketPrice` (`PUT /api/events/:id`) after a booking exists; verifies event price updates while `GET /api/bookings/me` and persisted `Booking` retain original `ticketPriceAtBookingPaise`, `totalPricePaise`, and INR values.
  - **Test B3**: Booking created and cancelled, followed by `DELETE /api/events/:id` → rejected with `409 CONFLICT` (`"Cannot delete event with existing booking history"`), and event remains persisted with restored `seatsAvailable`.

### 4. Full Verification Results
- `npm run test:unit --workspace=backend`: **19 files passed, 102 tests passed**
- `npm run test:integration --workspace=backend`: **16 files passed, 68 tests passed**
- `npm run typecheck --workspace=backend`: **passed** (`tsc --noEmit`)
- `npm run lint --workspace=backend`: **passed** (`eslint src tests`)
- `npm run build --workspace=backend`: **passed** (`tsc -p tsconfig.build.json`)

### 5. Git & Push Status
- **Commit**: `e514c2e1311b9eaf8e85c1c371ebd6ff27d5080b` (`test(api): cover duplicate keys and event booking lifecycle`) with `Co-authored-by: Google Antigravity <AI@users.noreply.github.com>`.
- **Push**: `a91b7f3..e514c2e  feature/phase-6-api-integration -> feature/phase-6-api-integration`.
- **Working tree**: `nothing to commit, working tree clean`.

### 6. Remaining Notes
- [checklist.md](file:///d:/Full-stack/Evently_Incubyte_Assessment/docs/checklist.md) Phase 6 checkbox was not modified in this cycle per scope restrictions; it can be updated when you approve Phase 6 completion or PR preparation.

Stopping here without creating a PR or starting Phase 7, and awaiting your review and approval.
