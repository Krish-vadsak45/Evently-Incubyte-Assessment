# Evently — REST API Reference

All endpoints are served under `/api`. Requests and responses use `application/json` (body size limit `16kb`). Monetary values in requests and responses use INR major units (`ticketPrice`, `ticketPriceAtBooking`, `totalPrice`) alongside exact integer paise fields (`ticketPricePaise`, `ticketPriceAtBookingPaise`, `totalPricePaise`) in responses.

> **Note:** All payloads and identifiers shown below are illustrative examples.

---

## Common Conventions

### Authentication Header

Protected endpoints require a Bearer JWT returned by `/api/auth/register` or `/api/auth/login`:

```http
Authorization: Bearer <jwt-token>
```

### Success Envelope

```json
{
  "success": true,
  "data": {}
}
```

### Error Envelope & Status Codes

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Human-readable error message",
    "details": [
      {
        "path": "fieldName",
        "message": "Validation error detail"
      }
    ]
  }
}
```

(`details` is included only for Zod validation failures.)

| HTTP Status | Error `code` | Typical Cause |
|---:|---|---|
| `400` | `BAD_REQUEST` | Zod validation failure, malformed JSON, invalid ObjectId (`CastError`), past-event booking/cancellation, or safe-integer overflow |
| `401` | `UNAUTHORIZED` | Missing/malformed Bearer token, invalid/expired JWT, user deleted, or invalid login credentials |
| `403` | `FORBIDDEN` | Non-admin accessing admin route (`authorize('admin')`), `includePast=true` without admin, cancelling another user's booking, or disallowed CORS origin |
| `404` | `NOT_FOUND` | Event, booking, or route not found |
| `409` | `CONFLICT` | Duplicate `email` or `eventCode`, insufficient seats, already-cancelled booking, deleting event with booking history, or moving event to past with confirmed bookings |
| `429` | `TOO_MANY_REQUESTS` | Auth rate limit exceeded (`30` requests per `15` minutes on `/api/auth/*`, skipped in `NODE_ENV=test`) |
| `503` | `SERVICE_UNAVAILABLE` | MongoDB disconnected on `/api/health` |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected server error (internal details hidden) |

---

## 1. Health

### `GET /api/health`

Lightweight readiness probe verifying Express and MongoDB connectivity without exposing secrets or internal configuration.

- **Auth**: Public
- **Success (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "status": "ok",
      "database": "connected"
    }
  }
  ```
- **Degraded (`503`)**:
  ```json
  {
    "success": false,
    "data": {
      "status": "degraded",
      "database": "disconnected"
    },
    "error": {
      "code": "SERVICE_UNAVAILABLE",
      "message": "Database connection is unavailable"
    }
  }
  ```

---

## 2. Authentication

### `POST /api/auth/register`

Registers a new regular user account and returns a signed `HS256` JWT.

- **Auth**: Public (rate-limited: 30 req / 15 min)
- **Request Body**:
  - `name` (`string`, trimmed, 2–100 chars, required)
  - `email` (`string`, trimmed, lowercased, valid email, required)
  - `password` (`string`, 8–128 chars, required)
- **Business Rules**:
  - Always creates the user with `role: "user"`; client-supplied `role` fields are ignored.
  - `passwordHash` is never returned.
- **Success (`201`)**:
  ```json
  {
    "success": true,
    "data": {
      "token": "<jwt-token>",
      "user": {
        "id": "674f1a2b3c4d5e6f7a8b9c0d",
        "name": "Ada Lovelace",
        "email": "ada@example.com",
        "role": "user",
        "createdAt": "2026-12-12T10:00:00.000Z"
      }
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST`), `409` (`CONFLICT` — email already registered), `429` (`TOO_MANY_REQUESTS`).

---

### `POST /api/auth/login`

Authenticates an existing user or admin and returns a signed `HS256` JWT.

- **Auth**: Public (rate-limited: 30 req / 15 min)
- **Request Body**:
  - `email` (`string`, trimmed, lowercased, valid email, required)
  - `password` (`string`, 1–128 chars, required)
- **Success (`200`)**: Same envelope as `POST /api/auth/register`.
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED` — generic `"Invalid email or password"`), `429` (`TOO_MANY_REQUESTS`).

---

## 3. Events

Allowed `category` enum values: `"concert"`, `"conference"`, `"sports"`, `"theatre"`, `"workshop"`, `"other"`.  
Allowed `sortBy` enum values: `"dateTime"`, `"ticketPrice"`, `"name"`, `"createdAt"`.  
Allowed `sortOrder` enum values: `"asc"`, `"desc"`.

### `GET /api/events`

Lists upcoming events (`dateTime > now`) with pagination and sorting.

- **Auth**: Public
- **Query Parameters**:
  - `page` (integer `>= 1`, default `1`)
  - `limit` (integer `1–100`, default `10`)
  - `sortBy` (default `"dateTime"`)
  - `sortOrder` (default `"asc"`)
- **Success (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "events": [
        {
          "id": "674f1a2b3c4d5e6f7a8b9c0e",
          "eventCode": "EVT-2027-01",
          "name": "Bengaluru Tech Summit",
          "description": "Annual engineering and architecture conference.",
          "venue": "Palace Grounds",
          "category": "conference",
          "dateTime": "2027-06-15T14:30:00.000Z",
          "ticketPrice": 750,
          "ticketPricePaise": 75000,
          "seatsAvailable": 120,
          "createdAt": "2026-12-12T10:00:00.000Z",
          "updatedAt": "2026-12-12T10:00:00.000Z"
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "totalItems": 1,
        "totalPages": 1,
        "hasNextPage": false,
        "hasPrevPage": false
      }
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST` for invalid query parameters).

---

### `GET /api/events/search`

Searches and filters events by keyword, name, venue, category, date range, and price range.

- **Auth**: Public by default (`includePast=false` or omitted); **Admin required** when `includePast=true` (`401` if unauthenticated, `403` if non-admin).
- **Query Parameters**:
  - Pagination & sorting: `page` (default `1`), `limit` (default `10`, max `100`), `sortBy` (default `"dateTime"`), `sortOrder` (default `"asc"`)
  - `q` (`string`, max 150 chars — case-insensitive escaped-regex match on `name` or `venue`)
  - `name` (`string`, max 150 chars — case-insensitive escaped-regex match on `name`)
  - `venue` (`string`, max 150 chars — case-insensitive escaped-regex match on `venue`)
  - `category` (`EventCategory`)
  - `startDate` (ISO date/time, inclusive lower bound)
  - `endDate` (ISO date/time, inclusive upper bound; must be `>= startDate`)
  - `minPrice` (INR number `>= 0`, max 2 decimals, safe paise)
  - `maxPrice` (INR number `>= 0`, max 2 decimals, safe paise; must be `>= minPrice`)
  - `includePast` (`"true" | "false"`, default `"false"`)
- **Success (`200`)**: Same envelope as `GET /api/events`.
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`).

---

### `GET /api/events/:id`

Retrieves a single event by MongoDB ObjectId.

- **Auth**: Public
- **Path Parameters**: `id` (24-char MongoDB ObjectId)
- **Success (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "event": {
        "id": "674f1a2b3c4d5e6f7a8b9c0e",
        "eventCode": "EVT-2027-01",
        "name": "Bengaluru Tech Summit",
        "description": "Annual engineering and architecture conference.",
        "venue": "Palace Grounds",
        "category": "conference",
        "dateTime": "2027-06-15T14:30:00.000Z",
        "ticketPrice": 750,
        "ticketPricePaise": 75000,
        "seatsAvailable": 120,
        "createdAt": "2026-12-12T10:00:00.000Z",
        "updatedAt": "2026-12-12T10:00:00.000Z"
      }
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST`), `404` (`NOT_FOUND`).

---

### `POST /api/events`

Creates a new upcoming event.

- **Auth & Role**: Authenticated `admin`
- **Request Body**:
  - `eventCode` (`string`, trimmed, uppercased, 3–32 chars, `/^[A-Z0-9_-]+$/i`, required)
  - `name` (`string`, trimmed, 3–150 chars, required)
  - `description` (`string`, trimmed, 10–3000 chars, required)
  - `venue` (`string`, trimmed, 2–150 chars, required)
  - `category` (`EventCategory`, required)
  - `dateTime` (valid ISO date/time strictly in the future, required)
  - `ticketPrice` (`number`, finite, `>= 0`, max 2 decimal places, converted to safe integer paise, required)
  - `seatsAvailable` (`number`, finite, non-negative safe integer, required)
- **Success (`201`)**: `{ "success": true, "data": { "event": { ... } } }`
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `409` (`CONFLICT` — duplicate `eventCode`).

---

### `PUT /api/events/:id`

Partially updates an existing event.

- **Auth & Role**: Authenticated `admin`
- **Path Parameters**: `id` (24-char MongoDB ObjectId)
- **Request Body**: Partial of `POST /api/events` (at least one field required).
- **Business Rules**:
  - Updating `ticketPrice` updates only future bookings; existing bookings retain their `ticketPriceAtBookingPaise` and `totalPricePaise` snapshots.
  - Moving `dateTime` into the past is rejected with `409 CONFLICT` when confirmed bookings exist.
- **Success (`200`)**: `{ "success": true, "data": { "event": { ... } } }`
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`), `409` (`CONFLICT`).

---

### `DELETE /api/events/:id`

Deletes an event if it has no booking history.

- **Auth & Role**: Authenticated `admin`
- **Path Parameters**: `id` (24-char MongoDB ObjectId)
- **Business Rules**: Blocked with `409 CONFLICT` if any booking (confirmed **or** cancelled) references the event.
- **Success (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "deletedId": "674f1a2b3c4d5e6f7a8b9c0e"
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`), `409` (`CONFLICT`).

---

### `POST /api/events/:id/add-seats`

Atomically increments `seatsAvailable` (`$inc`) for an event.

- **Auth & Role**: Authenticated `admin`
- **Path Parameters**: `id` (24-char MongoDB ObjectId)
- **Request Body**:
  - `seats` (`number`, finite, positive safe integer `>= 1`, required)
- **Business Rules**: Permitted for any existing event, including past events.
- **Success (`200`)**: `{ "success": true, "data": { "event": { ... } } }`
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`).

---

## 4. Bookings

### `POST /api/events/:id/book`

Atomically reserves seats and creates a confirmed booking inside a MongoDB transaction.

- **Auth & Role**: Authenticated user (`user` or `admin`)
- **Path Parameters**: `id` (24-char MongoDB ObjectId of the event)
- **Request Body**:
  - `tickets` (`number`, finite, positive safe integer `>= 1`, required)
- **Business Rules**:
  - `userId` is derived exclusively from `req.user.id`.
  - `ticketPriceAtBookingPaise` and `totalPricePaise` are computed server-side from the event's current `ticketPricePaise`; overflow beyond `Number.MAX_SAFE_INTEGER` aborts the transaction with `400 BAD_REQUEST`.
  - Rejects past events (`400`) and insufficient seats (`409`).
- **Success (`201`)**:
  ```json
  {
    "success": true,
    "data": {
      "booking": {
        "id": "674f1a2b3c4d5e6f7a8b9c0f",
        "userId": "674f1a2b3c4d5e6f7a8b9c0d",
        "eventId": "674f1a2b3c4d5e6f7a8b9c0e",
        "tickets": 2,
        "ticketPriceAtBooking": 750,
        "ticketPriceAtBookingPaise": 75000,
        "totalPrice": 1500,
        "totalPricePaise": 150000,
        "bookingDate": "2026-12-12T10:15:00.000Z",
        "status": "confirmed",
        "cancelledAt": null,
        "createdAt": "2026-12-12T10:15:00.000Z",
        "updatedAt": "2026-12-12T10:15:00.000Z"
      },
      "event": {
        "id": "674f1a2b3c4d5e6f7a8b9c0e",
        "eventCode": "EVT-2027-01",
        "name": "Bengaluru Tech Summit",
        "venue": "Palace Grounds",
        "category": "conference",
        "dateTime": "2027-06-15T14:30:00.000Z",
        "ticketPrice": 750,
        "ticketPricePaise": 75000,
        "seatsAvailable": 118
      }
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `404` (`NOT_FOUND`), `409` (`CONFLICT`).

---

### `GET /api/bookings/me`

Returns paginated booking history scoped strictly to the authenticated user, with populated event summaries.

- **Auth & Role**: Authenticated user (`user` or `admin`)
- **Query Parameters**:
  - `page` (integer `>= 1`, default `1`)
  - `limit` (integer `1–100`, default `10`)
  - `sortBy`: `"bookingDate"` (default), `"createdAt"`, `"totalPrice"`
  - `sortOrder`: `"desc"` (default), `"asc"`
  - `status`: optional `"confirmed"` or `"cancelled"`
- **Success (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "bookings": [
        {
          "id": "674f1a2b3c4d5e6f7a8b9c0f",
          "userId": "674f1a2b3c4d5e6f7a8b9c0d",
          "eventId": "674f1a2b3c4d5e6f7a8b9c0e",
          "tickets": 2,
          "ticketPriceAtBooking": 750,
          "ticketPriceAtBookingPaise": 75000,
          "totalPrice": 1500,
          "totalPricePaise": 150000,
          "bookingDate": "2026-12-12T10:15:00.000Z",
          "status": "confirmed",
          "cancelledAt": null,
          "createdAt": "2026-12-12T10:15:00.000Z",
          "updatedAt": "2026-12-12T10:15:00.000Z",
          "event": {
            "id": "674f1a2b3c4d5e6f7a8b9c0e",
            "eventCode": "EVT-2027-01",
            "name": "Bengaluru Tech Summit",
            "venue": "Palace Grounds",
            "category": "conference",
            "dateTime": "2027-06-15T14:30:00.000Z",
            "ticketPrice": 750,
            "ticketPricePaise": 75000,
            "seatsAvailable": 118
          }
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "totalItems": 1,
        "totalPages": 1,
        "hasNextPage": false,
        "hasPrevPage": false
      }
    }
  }
  ```
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`).

---

### `POST /api/bookings/:id/cancel`

Transactionally cancels a confirmed booking owned by the authenticated user and restores the exact ticket quantity to the event.

- **Auth & Role**: Authenticated owner (`req.user.id === booking.userId`)
- **Path Parameters**: `id` (24-char MongoDB ObjectId of the booking)
- **Business Rules**:
  - Fails with `403` if the booking belongs to another user.
  - Fails with `409` if already cancelled (duplicate cancellation).
  - Fails with `400` if the associated event has already started or reached its start time (`dateTime <= now`); transaction aborts without marking cancelled.
- **Success (`200`)**: `{ "success": true, "data": { "booking": { ... "status": "cancelled", "cancelledAt": "..." }, "event": { ... } } }`
- **Errors**: `400` (`BAD_REQUEST`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`), `409` (`CONFLICT`).
