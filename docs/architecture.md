# Evently — System Architecture & Free-Tier Deployment Design

## 1. Architectural Overview

Evently is a full-stack Event Ticket Booking System built as an npm workspaces monorepo (`backend` and `frontend`) under strict Test-Driven Development (RED -> GREEN -> REFACTOR).

### 1.1 Backend Layering (`backend/src/`)

- **`config/`**: Startup Zod environment parsing (`env.ts`) and Mongoose connection lifecycle (`database.ts`).
- **`errors/`**: Operational HTTP error hierarchy (`AppError`, `BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
- **`validators/`**: Zod request validation schemas (`body`, `params`, `query`) preventing mass assignment and invalid IDs.
- **`middleware/`**: Request validation, input sanitization against NoSQL operator injection, Bearer JWT authentication, role authorization, rate limiting, and centralized error handling.
- **`routes/`**: Express routers binding middleware and controller handlers (including `GET /api/health`).
- **`controllers/`**: Thin HTTP adapters delegating all business logic to services.
- **`services/`**: Domain rules, monetary calculations, ownership/eligibility validation, and MongoDB ACID transaction orchestration.
- **`repositories/`**: Isolated Mongoose queries and atomic conditional updates accepting optional `ClientSession`.
- **`models/`**: Mongoose schemas (`User`, `Event`, `Booking`), normalization, validation, and indexes.
- **`utils/`**: Integer paise monetary utilities (`money.ts`), hashing, and JWT helpers.
- **`app.ts` & `server.ts`**: `createApp(env)` constructs Express without binding a port or connecting to MongoDB (enabling Supertest isolation), while `server.ts` connects to MongoDB and handles graceful `SIGINT`/`SIGTERM` shutdown.

### 1.2 Frontend Architecture (`frontend/src/`)

Planned React + TypeScript + Vite + Tailwind CSS SPA communicating with the backend via `VITE_API_BASE_URL`, using React Router, TanStack Query, and React Hook Form.

- If `VITE_API_BASE_URL` is unset (e.g., isolated Vercel PR previews), the frontend must handle missing API configuration gracefully with a clear non-crashing UI notice rather than firing broken requests or connecting previews to production data.

---

## 2. Database Design & INR Monetary Precision

### 2.1 Collections & Relationships

```text
User (1) ────────< (N) Booking (N) >──────── (1) Event
       userId                    eventId
```

- **`User`**: `name`, `email` (trimmed, lowercase, unique `{ email: 1 }`), `passwordHash` (`select: false` and stripped in `toJSON`), `role` (`'user' | 'admin'`, default `'user'`), `timestamps`.
- **`Event`**: `eventCode` (trimmed, uppercase, unique `{ eventCode: 1 }`), `name`, `description`, `venue`, `category` (`'concert' | 'conference' | 'sports' | 'theatre' | 'workshop' | 'other'`), `dateTime` (UTC), `ticketPricePaise` (non-negative integer), `seatsAvailable` (non-negative integer), `timestamps`.
- **`Booking`**: `userId` (`ref: 'User'`), `eventId` (`ref: 'Event'`), `tickets` (integer `>= 1`), `ticketPriceAtBookingPaise` (integer price snapshot), `totalPricePaise` (backend-computed integer), `bookingDate` (UTC), `status` (`'confirmed' | 'cancelled'`), `cancelledAt`, `timestamps`.

### 2.2 INR Paise Representation

All prices and totals are stored in MongoDB as **non-negative integer paise** (`1 INR = 100 paise`) and computed via integer arithmetic in `backend/src/utils/money.ts` (`toPaise`, `fromPaise`, `calculateBookingTotalPaise`). This eliminates IEEE-754 floating-point drift (for example, `19.99 * 3 = 59.97` rather than `59.970000000000006`). API JSON payloads accept and expose INR decimal values (`ticketPrice`, `ticketPriceAtBooking`, `totalPrice`).

### 2.3 Search & Indexes

- Event name and venue search uses ReDoS-safe escaped case-insensitive `$regex` to support partial substring matching (which `$text` word stemming alone cannot match).
- Supporting `Event` indexes: `{ eventCode: 1 }` (unique), `{ dateTime: 1 }`, `{ category: 1, dateTime: 1 }`, `{ ticketPricePaise: 1, dateTime: 1 }`, `{ name: 1 }`, `{ venue: 1 }`.
- Supporting `Booking` indexes: `{ userId: 1, bookingDate: -1 }`, `{ eventId: 1, status: 1 }`, `{ _id: 1, userId: 1, status: 1 }`.

---

## 3. Transactions & Concurrency Strategy

- **Production / Development**: MongoDB Atlas M0 provisions a 3-node replica set, enabling multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction(...)`).
- **Automated Testing**: Database, transaction, integration, and concurrency tests run exclusively against `MongoMemoryReplSet` (1-node WiredTiger replica set via `mongodb-memory-server`), never against MongoDB Atlas.
- **Booking & Cancellation Safety**: Atomic conditional updates (`seatsAvailable: { $gte: tickets }`, `status: 'confirmed'`) inside `session.withTransaction(...)` ensure concurrent requests cannot oversell seats or restore cancelled seats more than once.

---

## 4. Free-Tier Hosting, Security & CI/CD

### 4.1 Hosting Stack (100% Free Tier)

- **Frontend**: Vercel Hobby (deployed from `main`; PR previews disconnected from production data by leaving `VITE_API_BASE_URL` unset on Preview scope).
- **Backend**: Render Free Web Service (Node.js 22, binds `process.env.PORT`, stateless with zero local disk persistence, `Auto-Deploy: After CI Checks Pass` enabled in Render settings).
- **Database**: MongoDB Atlas M0 Free Tier (512 MB limit, logical separation using distinct database names `evently_dev` vs `evently_prod` in the Atlas-generated `mongodb+srv://` URI, driver default authentication without hardcoded mechanisms, least-privilege DB user).
- **Health Endpoint (`GET /api/health`)**: Lightweight readiness check verifying Express and Mongoose connection state (`200 ok` when connected, `503 degraded` when disconnected) without exposing secrets or internal configuration.

### 4.2 Documented Free-Tier Limitations

- **Render Free**: Services spin down after ~15 minutes of inactivity, causing a 30–60 second cold start on the next request, and share a 750-hour monthly free quota. No keep-alive ping workarounds are used, and zero-downtime or production-grade availability is **not** claimed. Because Render Free uses dynamic outbound IPs, Atlas Network Access must permit Render traffic (documented alongside least-privilege DB credentials).
- **Vercel Hobby**: Does not include Pro/Enterprise Deployment Checks inside Vercel; gating relies on GitHub Branch Protection requiring `.github/workflows/ci.yml` to pass before merging PRs into `main`.
- **MongoDB Atlas M0**: 512 MB storage and ~100 ops/sec soft throughput limit; automated tests remain isolated on `MongoMemoryReplSet`.

### 4.3 Solo-Developer Git & CI Workflow

1. Create a feature branch (`feature/*`) from `main`.
2. Implement using RED -> GREEN -> REFACTOR TDD and run local checks.
3. Push the branch and open a Pull Request into `main` (no second reviewer approval required).
4. GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, lint, typecheck, unit tests, integration/concurrency tests, and production builds.
5. Merge into `main` once CI passes; Vercel Hobby and Render Free deploy from `main`.
