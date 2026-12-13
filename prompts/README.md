# AI Conversation History (`prompts/`)

This directory preserves the development conversation history used during the creation of **Evently** (Incubyte Software Craftsperson Apprenticeship Assessment).

## Organization

All phases (`Phase 0` through `Phase 13`, 67 user prompts and visible assistant responses from Antigravity session `a2ac0c40-6d59-456f-beed-d3ebe4d0600f`) are organized chronologically:

| File | Phase Covered | Prompts |
|---|---|---:|
| [`phase-00-setup.md`](phase-00-setup.md) | Phase 0 — Repository & Environment Setup | 4 |
| [`phase-01-foundation.md`](phase-01-foundation.md) | Phase 1 — Architecture, Database & Initial CI | 6 |
| [`phase-02-authentication.md`](phase-02-authentication.md) | Phase 2 — Authentication & Authorization | 1 |
| [`phase-03-event-management.md`](phase-03-event-management.md) | Phase 3 — Event Management & Search | 5 |
| [`phase-04-booking-engine.md`](phase-04-booking-engine.md) | Phase 4 — Booking Engine & Concurrency | 5 |
| [`phase-05-booking-cancellation.md`](phase-05-booking-cancellation.md) | Phase 5 — Cancellation & Seat Management | 7 |
| [`phase-06-api-hardening.md`](phase-06-api-hardening.md) | Phase 6 — API Integration & Backend Hardening | 4 |
| [`phase-07-frontend-foundation.md`](phase-07-frontend-foundation.md) | Phase 7 — Frontend Foundation | 5 |
| [`phase-08-user-features.md`](phase-08-user-features.md) | Phase 8 — User-Facing Features | 5 |
| [`phase-09-admin-features.md`](phase-09-admin-features.md) | Phase 9 — Admin Features | 4 |
| [`phase-10-integration.md`](phase-10-integration.md) | Phase 10 — Frontend & Backend Integration + Playwright E2E | 4 |
| [`phase-11-quality-security.md`](phase-11-quality-security.md) | Phase 11 — Quality & Security Verification | 4 |
| [`phase-12-documentation.md`](phase-12-documentation.md) | Phase 12 — Documentation & Release Readiness | 4 |
| [`phase-13-deployment.md`](phase-13-deployment.md) | Phase 13 — Free-Tier Deployment & Production Readiness | 9 |
| [`antigravity-phase-13-excerpt.md`](antigravity-phase-13-excerpt.md) | Earlier Phase 13 UI Excerpt (preserved) | — |

## Export & Redaction Policy

- Original user prompts and visible assistant responses are preserved verbatim in chronological order; organizational headings were added for navigation.
- Internal chain-of-thought (`thinking`) and raw tool execution logs are omitted.
- Real credentials, passwords, JWTs, and live MongoDB connection strings are excluded/redacted; only environment variable names and safe `.env.example` placeholders appear.
- Treat raw conversation logs as AI-transparency records only—never as a substitute for verified code, test results, or build evidence.
