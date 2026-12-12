# Evently — System Architecture

## 1. Architectural Overview

Evently is a full-stack Event Ticket Booking System organized as an npm workspaces monorepo (`backend` and `frontend`, plus Playwright `e2e` tests at the root).

```mermaid
flowchart LR
  Browser["Browser (React 19 + Vite + Tailwind v4)"]
  Router["React Router v7 & ErrorBoundary"]
  Query["TanStack Query v5 + AuthContext"]
  ApiClient["Typed Fetch apiClient"]
  Express["Express 5 REST API"]
  Middleware["Helmet, CORS (403), Auth Rate Limiter, Zod Validation, JWT Auth"]
  Services["Domain Services (Auth, Event, Booking)"]
  Repos["Mongoose Repositories & Atomic Updates"]
  Mongo["MongoDB (Atlas M0 / MongoMemoryReplSet)"]

  Browser --> Router --> Query --> ApiClient
  ApiClient -->|"HTTPS JSON + Bearer JWT"| Express
  Express --> Middleware --> Services --> Repos --> Mongo
```

---

## 2. Backend Architecture (`backend/src/`)

The Express 5 backend follows a strict layered architecture with dependency injection and zero business logic in HTTP handlers:

- **`app.ts` & `server.ts`**:
  - `createApp(env)` wires middleware and routes without opening a port or connecting to MongoDB, allowing isolated Supertest testing.
  - `server.ts` connects to MongoDB, binds `env.port`, and attaches `createGracefulShutdownHandler` for `SIGINT`/`SIGTERM` with a single idempotent finalization path, a 10-second `unref()`ed bounded timeout, and `server.closeAllConnections?.()` on timeout.
- **`config/`**:
  - `env.ts`: Zod-validated startup environment configuration (`parseEnv`, `getEnv`, `resetEnvCache`).
  - `database.ts`: Mongoose connection and disconnection lifecycle.
  - `transaction.ts`: `ITransactionRunner` and `MongooseTransactionRunner` wrapping `mongoose.startSession()`, `session.withTransaction(...)`, and `session.endSession()` in a `finally` block.
- **`errors/`**: Operational `AppError` hierarchy (`BadRequestError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409).
- **`validators/`**: Zod schemas for request bodies, params, and queries (`auth.validator.ts`, `event.validator.ts`, `booking.validator.ts`), rejecting unknown or out-of-range values before controller execution.
- **`middleware/`**:
  - `validateRequest.ts`: `validateBody`, `validateParams`, and `validateQuery`. Query and param results are attached to `req.validatedQuery` and `req.validatedParams` rather than mutating Express 5's read-only `req.query` / `req.params`.
  - `auth.middleware.ts`: `createAuthenticateMiddleware` verifies `HS256` Bearer JWTs and re-queries MongoDB (`userRepository.findById`) to verify user existence and authoritative `role`; `authorize(...roles)` enforces role-based access (`403` on mismatch).
  - `errorHandler.ts`: Maps `AppError`, Mongoose `E11000` (`409`), `CastError` (`400`), `ValidationError` (`400`), malformed JSON (`400`), and unexpected errors (`500` without leaking internal stack details) into a uniform JSON error envelope.
  - Security middleware in `app.ts` / `auth.routes.ts`: `helmet()`, `cors()` rejecting disallowed origins with `ForbiddenError` (`403`), `express.json({ limit: '16kb' })`, and `express-rate-limit` (`15m / 30 req`, skipped in `NODE_ENV === 'test'`) on `/api/auth/register` and `/api/auth/login`.
- **`routes/` & `controllers/`**: Thin HTTP adapters (`health.routes.ts`, `auth.routes.ts`, `event.routes.ts`, `booking.routes.ts`) delegating to domain services. `GET /api/events/search` gates `includePast=true` behind `authenticate` + `authorize('admin')`.
- **`services/` & `repositories/`**:
  - `AuthService`: Email normalization, `bcrypt` hashing, hardcoded `'user'` role on public registration, and `HS256` JWT issuance.
  - `EventService`: Upcoming listing, escaped-regex search (`escapeRegex`), unique `eventCode` normalization, past-date update protection when confirmed bookings exist, deletion blocking whenever any booking history exists, and admin `addSeats` (supported for both upcoming and past events).
  - `BookingService`: Transactional booking (`reserveSeats` -> `calculateBookingTotalPaise` -> `createBooking`) and transactional cancellation (`cancelConfirmedBooking` -> `restoreSeats`).

---

## 3. Database Design, Indexes & INR Monetary Precision

### 3.1 Collections & Relationships

```text
User (1) ────────< (N) Booking (N) >──────── (1) Event
       userId                    eventId
```

- **`User`** ([User.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/models/User.ts)): `name`, `email` (trimmed, lowercase), `passwordHash` (`select: false` and stripped in `toJSON`), `role` (`'user' | 'admin'`, default `'user'`), `timestamps`.
- **`Event`** ([Event.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/models/Event.ts)): `eventCode` (trimmed, uppercase), `name`, `description`, `venue`, `category` (`'concert' | 'conference' | 'sports' | 'theatre' | 'workshop' | 'other'`), `dateTime` (UTC), `ticketPricePaise` (non-negative safe integer), `seatsAvailable` (non-negative safe integer), `timestamps`.
- **`Booking`** ([Booking.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/models/Booking.ts)): `userId` (`ref: 'User'`), `eventId` (`ref: 'Event'`), `tickets` (positive safe integer), `ticketPriceAtBookingPaise` (immutable price snapshot), `totalPricePaise` (server-computed integer paise), `bookingDate` (UTC), `status` (`'confirmed' | 'cancelled'`), `cancelledAt` (`Date | null`), `timestamps`.

### 3.2 Indexes

- **`User`**: `{ email: 1 }` (`unique: true`)
- **`Event`**: `{ eventCode: 1 }` (`unique: true`), `{ dateTime: 1 }`, `{ category: 1, dateTime: 1 }`, `{ ticketPricePaise: 1, dateTime: 1 }`, `{ name: 1 }`, `{ venue: 1 }`
- **`Booking`**: `{ userId: 1, bookingDate: -1 }`, `{ eventId: 1, status: 1 }` (the earlier `{ _id: 1, userId: 1, status: 1 }` index was removed because `_id` is already uniquely indexed)

### 3.3 INR Paise Representation

All prices and totals are stored in MongoDB as **non-negative integer paise** (`1 INR = 100 paise`) via `toPaise`, `fromPaise`, and `calculateBookingTotalPaise` in [money.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/backend/src/utils/money.ts). Safe-integer bounds (`Number.isSafeInteger`) are enforced both at Zod validation and inside `money.ts` so overflow produces `400 BAD_REQUEST` and aborts any active transaction cleanly.

---

## 4. Transactional Booking & Cancellation Flow

```mermaid
sequenceDiagram
  actor User
  participant Ctrl as BookingController
  participant Svc as BookingService
  participant Tx as MongooseTransactionRunner
  participant EventRepo as EventRepository
  participant BookingRepo as BookingRepository

  User->>Ctrl: POST /api/events/:id/book { tickets }
  Ctrl->>Svc: bookTickets(req.user.id, eventId, tickets)
  Svc->>Tx: runInTransaction(session)
  Tx->>EventRepo: reserveSeats(eventId, tickets, now, session)
  alt Event missing / past / insufficient seats
    EventRepo-->>Tx: null
    Tx->>EventRepo: findById(eventId, session)
    Tx-->>Ctrl: Throw 404 / 400 / 409 (transaction aborted)
  else Seats decremented atomically
    EventRepo-->>Tx: updated EventRecord
    Tx->>Tx: calculateBookingTotalPaise(ticketPricePaise, tickets)
    Tx->>BookingRepo: createBooking(snapshot + totalPricePaise, session)
    BookingRepo-->>Tx: BookingRecord
    Tx-->>Ctrl: Commit & return 201 { booking, event }
  end
```

- **Cancellation**: Inside one transaction, `cancelConfirmedBooking` atomically matches `{ _id, userId, status: 'confirmed' }` and sets `status: 'cancelled'` + `cancelledAt`, then `restoreSeats` atomically increments `seatsAvailable` only if `dateTime > now`. Any failure aborts the transaction so neither booking state nor seat count can drift.
- **Automated Tests**: All transaction, repository, route, and concurrency tests execute against `MongoMemoryReplSet` (1-node WiredTiger replica set via `mongodb-memory-server`), never against production or personal MongoDB Atlas clusters.

---

## 5. Frontend Architecture (`frontend/src/`)

- **Stack**: React 19, TypeScript (strict), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, TanStack Query v5.
- **Providers & Routing** ([App.tsx](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/App.tsx), [AppRoutes.tsx](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/routes/AppRoutes.tsx)):
  - `BrowserRouter` -> `QueryClientProvider` (`staleTime: 30_000`, `retry: 1`, `refetchOnWindowFocus: false`) -> `AuthProvider` -> `ErrorBoundary` -> `AppRoutes`.
  - Route guards: `ProtectedRoute` (`/bookings`), `AdminRoute` (`/admin`, `/admin/events/new`, `/admin/events/:id/edit`), and `GuestOnlyRoute` (`/login`, `/register` with `resolveSafeRedirect` to preserve safe post-login destinations).
- **Authentication & API Client**:
  - [AuthContext.tsx](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/contexts/AuthContext.tsx) persists `{ token, user }` in `localStorage` (`evently_auth`), validates client-side JWT expiry (`isJwtExpired`) on hydration, and clears both `localStorage` and `queryClient` cache on `logout()` or `401` responses from authenticated endpoints.
  - [client.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/api/client.ts) wraps `fetch`, parses `{ success, data }` / `{ success: false, error }`, throws `ApiConfigurationError` gracefully if `VITE_API_BASE_URL` is missing/invalid, and triggers the registered `401` handler before body parsing for authenticated non-credential requests.
- **Data Fetching & Forms**:
  - Query key factories and mutation invalidations live in [useEvents.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/hooks/useEvents.ts), [useBookings.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/hooks/useBookings.ts), and [useAdminEvents.ts](file:///d:/Full-stack/Evently_Incubyte_Assessment/frontend/src/hooks/useAdminEvents.ts).
  - Forms (`LoginPage`, `RegisterPage`, `BookingForm`, `EventForm`, `AddSeatsModal`) use native controlled React state and client-side validation paired with backend Zod error mapping (`ApiError.details`), without React Hook Form.
- **UI Organization**: Shared primitives (`Button`, `Input`, `Card`, `Badge`, `ConfirmModal`, `ErrorBoundary`, `ErrorState`, `EmptyState`, `LoadingState`, `Pagination`, `PageContainer`) live in `components/`, domain UI in `features/{events,bookings,admin}/`, layout shell in `layouts/AppShell.tsx`, and route views in `pages/`.

---

## 6. CI/CD & Free-Tier Hosting Architecture

### 6.1 GitHub Actions CI ([.github/workflows/ci.yml](file:///d:/Full-stack/Evently_Incubyte_Assessment/.github/workflows/ci.yml))

Runs on `push` and `pull_request` targeting `main` with two sequential jobs:

1. **`ci` (`Build, Lint, Typecheck & Test`)**: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:unit --workspace=backend`, `npm run test:integration --workspace=backend` (`MongoMemoryReplSet`), `npm run test --workspace=frontend`, and `npm run build`.
2. **`e2e` (`End-to-End Browser Tests (Playwright)`, `needs: ci`)**: `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:e2e`, and uploads `playwright-report/` and `test-results/` artifacts on failure.

### 6.2 Free-Tier Hosting Stack

- **Frontend**: Vercel Hobby (`frontend/vercel.json` SPA rewrite; `VITE_API_BASE_URL` intentionally unset on isolated PR previews).
- **Backend**: Render Free Web Service (Node 22, binds `process.env.PORT`, `TRUST_PROXY=true`, stateless, auto-deploys after CI checks pass). Free instances spin down after inactivity (~15 minutes), causing a 30–60s cold start on the next request; zero-downtime availability is not claimed.
- **Database**: MongoDB Atlas M0 Free Tier (512 MB limit, replica set enabling ACID transactions, least-privilege DB user, logical DB separation).
