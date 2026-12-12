# Evently — Free-Tier Deployment Guide

> **Scope:** This guide describes a free-tier educational/portfolio deployment using **Vercel Hobby** (frontend), **Render Free Web Service** (backend), and **MongoDB Atlas Free (M0)** (database). It is **not** a production-grade or high-availability setup.

---

## 1. Local Pre-Flight Verification

Before deploying, verify the monorepo builds cleanly from the repository root:

```bash
npm run lint
npm run typecheck
npm run build
```

- `npm run build` compiles the backend TypeScript (`backend/dist/server.js`, started via `npm run start --workspace=backend`) and builds the frontend Vite bundle (`frontend/dist/`).

---

## 2. Database Setup — MongoDB Atlas Free (M0)

Evently requires a MongoDB **replica set** for multi-document ACID transactions (`BookingService`). Atlas M0 provides a 3-node replica set.

1. Create an **M0 Free** cluster in MongoDB Atlas (no credit card required).
2. Create a **least-privilege database user** scoped to the target database (for example `evently_prod`) with `readWrite` privileges only (do not use an Atlas Admin user for runtime traffic).
3. Configure **Network Access** so Render's dynamic outbound IPs can connect (for example `0.0.0.0/0` paired with strong credentials and least-privilege user permissions, since Render Free does not provide static outbound IPs).
4. Copy the Atlas-generated `mongodb+srv://` connection string (do **not** commit it to Git).

---

## 3. Backend Deployment — Render Free Web Service

Repository Blueprint: [`render.yaml`](../render.yaml) (run from repository root so `package-lock.json` is resolved for npm workspaces).

### Render Settings (Blueprint or Dashboard)

| Setting | Value |
|---|---|
| **Root Directory** | `.` (repository root) |
| **Runtime** | Node (`>= 22.0.0` per `package.json` `engines`) |
| **Instance Type** | Free |
| **Build Command** | `npm ci && npm run build --workspace=backend` |
| **Start Command** | `npm run start --workspace=backend` |
| **Health Check Path** | `/api/health` |
| **Auto-Deploy** | `After CI Checks Pass` (in Render service settings) |

### Backend Environment Variables (Entered Manually in Render)

| Variable | Required | Value / Notes | Secret |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | No |
| `PORT` | Auto | Provided automatically by Render | No |
| `TRUST_PROXY` | Yes | `true` (required behind Render's proxy for rate limiting) | No |
| `MONGODB_URI` | Yes | Atlas M0 `mongodb+srv://...` connection string | **Yes** |
| `JWT_SECRET` | Yes | Unique cryptographically random secret (`>= 32` characters) | **Yes** |
| `JWT_EXPIRES_IN` | No | `1d` (default) | No |
| `BCRYPT_ROUNDS` | No | `12` (default) | No |
| `CLIENT_URL` | Yes | Exact deployed Vercel HTTPS origin (e.g. `https://<app>.vercel.app`, no trailing slash) | No |

> **Admin Bootstrap:** Never place `ADMIN_PASSWORD` in frontend env vars or tracked files. Run `npm run seed:admin --workspace=backend` once from a trusted local shell (or temporary env) targeting the target `MONGODB_URI` with `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` set, then clear those temporary variables.

---

## 4. Frontend Deployment — Vercel Hobby

SPA routing is already configured in [`frontend/vercel.json`](../frontend/vercel.json).

### Vercel Project Settings

| Setting | Value |
|---|---|
| **Root Directory** | `frontend` |
| **Include files outside Root Directory** | Enabled (default on new Vercel projects; required so Vercel sees root `package-lock.json`) |
| **Framework Preset** | Vite |
| **Install Command** | Default / Automatic (do **not** override with bare `npm ci`, as `package-lock.json` is at repo root; if an explicit override is ever needed, use `cd .. && npm ci`) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

### Frontend Environment Variables

| Variable | Scope | Value / Notes | Secret |
|---|---|---|---|
| `VITE_API_BASE_URL` | **Production only** | Deployed Render API URL ending in `/api` (e.g. `https://<service>.onrender.com/api`) | No |

- Leave `VITE_API_BASE_URL` **unset** on Vercel **Preview** deployments so PR previews remain disconnected from production data (`apiClient` handles missing `VITE_API_BASE_URL` gracefully via `ApiConfigurationError`).
- Never place `MONGODB_URI`, `JWT_SECRET`, or `ADMIN_PASSWORD` in Vercel/Vite environment variables.

---

## 5. Free-Tier Provider Limitations

- **Render Free**:
  - Sleeps after **15 minutes of inactivity** and takes **approximately one minute to wake** (cold start).
  - **Not recommended by Render for production applications** and provides no zero-downtime or uptime SLA.
  - Bandwidth/build usage may trigger supplementary billing if a payment method exists; without one, usage limits can suspend services or builds.
- **MongoDB Atlas Free (M0)**:
  - Automatically **pauses after 30 days without database connections**.
  - Hard limits include **0.5 GB storage** (data + indexes), **500 concurrent connections**, and **100 operations per second**.
- **Vercel Hobby**:
  - Restricted to **personal/non-commercial use** only.
  - Subject to monthly Hobby usage limits (exceeding limits pauses deployments rather than charging without a card).
- Free-tier limits and pricing policies are controlled by each provider and are not guaranteed to remain unchanged regardless of usage.
