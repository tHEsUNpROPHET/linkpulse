# LinkPulse — URL Shortener & Click Telemetry

Built by **Wojciech Kozłowski** using AI-assisted development (Google Antigravity).

A full-stack URL shortener with custom aliases, link expiration, downloadable QR codes, public stats pages, and real-time click telemetry built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Neon Serverless PostgreSQL**.

## Key Features
- **Instant URL Shortening:** Create auto-generated or custom short aliases with strict `http(s)` URL validation and reserved-route protection.
- **Real-Time Click Analytics:** Every redirect (`/[slug]`) logs timestamp, referrer domain, device type, browser, OS, and country (`x-vercel-ip-country`) into PostgreSQL and renders 14-day time-series charts (`Recharts`) plus breakdown bars.
- **One-Click Demo Account:** Pre-seeded demo workspace (`demo@linkpulse.dev`) with realistic links and 14 days of click analytics so reviewers can test the dashboard immediately.
- **Expiring & Pausable Links:** Pause/resume redirects anytime or schedule automatic expiration timestamps with branded status screens.
- **Downloadable QR Codes:** Automatic 512×512 PNG QR code generation for every short link.
- **Shareable Public Stats:** Per-link toggle to expose live analytics at `/stats/[slug]`.
- **API Hygiene:** Zod request validation, sliding-window rate limiting (`429` + `X-RateLimit-*` headers), bcrypt password hashing, and `HttpOnly` JWT session cookies.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, QRCode
- **Backend:** Next.js Route Handlers (REST API), Zod, Jose (JWT), bcryptjs
- **Database:** Neon Serverless PostgreSQL (`@neondatabase/serverless`)
- **Hosting:** Vercel (Hobby Tier)

## Database Schema
- `users` — account credentials (`id`, `email`, `name`, `password_hash`, `created_at`)
- `links` — short links (`id`, `user_id`, `slug`, `original_url`, `title`, `is_active`, `is_public_stats`, `expires_at`, `click_count`, `created_at`, `updated_at`)
- `clicks` — redirect telemetry (`id`, `link_id`, `clicked_at`, `referrer`, `device_type`, `browser`, `os`, `country`)

Schema tables and indexes initialize automatically on first connection via `ensureSchema()`.

## REST API Overview
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account and set session cookie |
| `POST` | `/api/auth/login` | Sign in with email & password |
| `POST` | `/api/auth/demo` | Sign into the pre-seeded Demo Workspace |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/links` | List authenticated user's links & KPI summary |
| `POST` | `/api/links` | Create a new short link (rate-limited) |
| `GET` | `/api/links/[id]` | Get link details + 14-day click analytics |
| `PATCH` | `/api/links/[id]` | Update destination, title, expiry, active or public-stats flags |
| `DELETE` | `/api/links/[id]` | Permanently delete a link and its click history |
| `GET` | `/api/stats/[slug]` | Public read-only analytics for a link |
| `GET` | `/api/health` | Database connectivity health check |

## Local Development
1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` (from Neon Postgres) and `JWT_SECRET`.
2. Install dependencies and run the dev server:
```bash
npm install
npm run dev
```
3. Open `http://localhost:3000`.
