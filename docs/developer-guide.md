# Digital APMC Platform — Developer Guide

## 1. Stack

| Layer | Tech |
|---|---|
| API | Node.js, Express, TypeScript, Prisma ORM, MySQL 8 |
| Auth | JWT (access + refresh), bcrypt password hashing, RBAC |
| Web | React 19, Vite, TypeScript, Tailwind CSS, Zustand, React Query |
| Infra | npm workspaces monorepo (`apps/api`, `apps/web`) |

## 2. Prerequisites

- Node.js >= 20.11
- A MySQL 8 instance (local install or Docker)
- npm (workspaces are used; do not use yarn/pnpm on this repo)

## 3. First-time setup

```bash
# from repo root
npm install

# API environment
cp apps/api/.env.example apps/api/.env
# then edit apps/api/.env — see "Environment variables" below
```

### Database

Point `DATABASE_URL` in `apps/api/.env` at a real MySQL instance. If you don't
have one, the fastest path is Docker:

```bash
docker run -d --name dalal-mysql \
  -e MYSQL_ROOT_PASSWORD=password \
  -e MYSQL_DATABASE=digital_apmc \
  -p 3308:3306 mysql:8.0
```

```
DATABASE_URL="mysql://root:password@localhost:3308/digital_apmc"
```

Then run migrations and seed data:

```bash
cd apps/api
npx prisma migrate deploy   # applies committed migrations
npm run seed                # creates demo users + sample data
```

Seeded accounts (password for all: `Password@123`):

| Role | Mobile |
|---|---|
| SUPER_ADMIN | 9999999999 |
| DALAL | 9876543210 |
| FARMER | 9825000001 |
| BUYER | 9825000002 |

### Environment variables (`apps/api/.env`)

`.env.example` ships with **placeholder values only** — you must generate your
own secrets for anything beyond local dev:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use the output for `JWT_ACCESS_SECRET` and a second run for
`JWT_REFRESH_SECRET`. Never reuse the example values outside a throwaway local
DB — the middleware only enforces a minimum length (32 chars), not entropy.

`CORS_ORIGIN` must exactly match the origin the browser loads the web app
from (protocol + host + port). If Vite falls back to a different port because
5173 is already taken (it logs "Port 5173 is in use, trying another one..."),
every API request will fail client-side with an opaque "Failed to fetch" /
CORS error and no server-side error will show up in the API logs — check the
terminal Vite actually started on before assuming the API is broken. Prefer
running `vite --strictPort` in this repo so a port conflict fails loudly
instead of silently shifting ports.

### Running the app

```bash
npm run dev   # from repo root: runs both api and web concurrently
```

- API: http://localhost:4000 (health check: `GET /health`)
- Web: http://localhost:5173

Or run each independently:

```bash
npm run dev --workspace apps/api
npm run dev --workspace apps/web
```

## 4. Architecture

### API (`apps/api/src`)

Layered, one direction of dependency: `routes → controllers → services →
repositories → prisma`.

- `routes/v1/*` — Express routers, wire up `validateBody(zodSchema)` +
  `requireAuth`/`requireRole` + controller.
- `controllers/*` — thin, extract `req.user`/`req.body`, call the service,
  wrap the response with `ok()`/`created()`.
- `services/*` — business logic, authorization checks that depend on
  business rules (e.g. tenant scoping by `dalalId`).
- `repositories/*` — the only files that call `prisma.*` directly.
- `validators/*` — Zod schemas, one per route group.
- `middlewares/` — `auth.middleware.ts` (JWT verification, attaches
  `req.user`), `validate.middleware.ts`, `error.middleware.ts` (central error
  → HTTP mapping), `security.middleware.ts` (helmet, cors, rate limit).

Multi-tenancy model: a `DalalProfile` is the tenant root. `FarmerProfile` and
`BuyerProfile` optionally belong to a `dalalId`. Most list/detail endpoints
scope queries by `req.user.dalalId` — when adding a new resource, always scope
reads/writes by the acting user's tenant ID, never trust an ID from the
request body/params alone for cross-tenant resources.

### Auth flow

`POST /auth/register` and `POST /auth/login` return `{ user, accessToken,
refreshToken }`. The access token is short-lived (15m default) and carries
`{ sub, role, dalalId?, farmerId?, buyerId? }`. `POST /auth/refresh-token`
exchanges a valid refresh token (hashed and stored per-user) for a new pair.

**Important**: registration is intentionally restricted to `DALAL`, `FARMER`,
`BUYER` (see `validators/auth.validator.ts`). `SUPER_ADMIN`, `APMC_ADMIN`, and
`STAFF` accounts must be created by an authenticated admin — there is
currently no admin-provisioning endpoint built yet; the seed script is the
only way to create one today. If you add one, do not add those roles back to
the public register schema.

Each self-service role requires its profile to be created in the same
transaction as the `User` row (see `repositories/user.repository.ts`
`create()`). If you add a new self-registerable role, you must extend both
the `registerSchema` discriminated union and this transaction — skipping the
profile row will make every tenant-scoped endpoint 400 for that user
immediately after signup (this was the exact bug fixed on 2026-07-06).

### Web (`apps/web/src`)

- `features/*` — one folder per domain area (auth, dashboard, farmers,
  arrivals, sales, buyers, market-rates, whatsapp, voice, diary, auctions).
- `store/auth-store.ts` — Zustand store, persists `{ token, refreshToken,
  user }` to `localStorage`.
- `lib/api.ts` — thin `fetch` wrapper (`apiGet`/`apiPost`), reads
  `VITE_API_URL` (defaults to `http://localhost:4000/api/v1`).
- `components/layout/AppShell.tsx` — sidebar/topbar shell, filters nav items
  by `user.role`.

**Known gap**: the `Dashboard` feature component only implements the DALAL
view. FARMER/BUYER/SUPER_ADMIN/APMC_ADMIN/STAFF logins succeed and the shell
nav correctly narrows to role-appropriate items, but the dashboard body still
issues Dalal-scoped API calls (`/arrivals`, `/farmers`, `/dashboard/summary`,
etc.), which the API correctly rejects with 403 for non-Dalal roles. Building
role-specific dashboards is a real feature, not a bug fix — scope it
separately before promising those roles a working UI.

## 5. Database migrations

Migrations live in `apps/api/prisma/migrations/`, applied with
`prisma migrate dev` (local) or `prisma migrate deploy` (CI/production —
never runs interactively, never drops data).

When you change `prisma/schema.prisma`, run:

```bash
npx prisma migrate dev --name <short_description>
```

Do **not** hand-edit a migration's `migration.sql` to "add a table" — Prisma
computes migrations as a diff against the previous migration's cumulative
state. A migration file that re-declares tables already created by an
earlier migration (all `CREATE TABLE`, no `ALTER TABLE`) will fail on a fresh
database with `Table '<x>' already exists` (P3018) the moment someone other
than the original author (who had a already-migrated local DB) tries to set
up the project. This exact issue existed in this repo's three original
migrations and was fixed by regenerating a single consolidated migration
from `schema.prisma`.

## 6. Testing

`apps/api/tests` exists but is currently empty — there is no automated test
suite yet. Before shipping to production, prioritize:
1. Integration tests for `auth.service.ts` register/login (the exact area
   that broke).
2. Tenant-isolation tests: verify a DALAL cannot read/write another
   DALAL's farmers/arrivals/sales via ID guessing (IDOR).

## 7. Build & deploy

```bash
npm run build     # tsc for api, tsc+vite build for web
npm run typecheck # both workspaces
npm run lint      # both workspaces
```

Before deploying:
- Set real, unique secrets for `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`.
- Set `NODE_ENV=production` and `CORS_ORIGIN` to the real web origin(s)
  (comma-separated if multiple).
- Run `prisma migrate deploy` against the production DB as part of your
  release step (not `migrate dev`).
- There is no Dockerfile/CI config in the repo yet — add one before treating
  this as "deployed," rather than "runs on a laptop."

## 8. Fixed in this pass (2026-07-06)

- Consolidated the broken Prisma migration history into one clean migration.
- Closed a privilege-escalation hole: public `/auth/register` could create
  `SUPER_ADMIN`/`APMC_ADMIN` accounts; now restricted to `DALAL`/`FARMER`/`BUYER`.
- Registration now creates the role profile (`DalalProfile`/`FarmerProfile`/
  `BuyerProfile`) transactionally with the `User` row — this was the actual
  cause of "signup succeeds but the dashboard never loads."
- Fixed cross-tenant IDOR on orders: `GET /orders` returned every tenant's
  orders to any authenticated buyer/dalal; `POST /orders` trusted a
  client-supplied `buyerId`, letting a buyer place orders as someone else;
  `POST /matches/orders/:orderId/generate` had no ownership check at all.
  All three now scope by the authenticated actor.
- Stopped leaking bcrypt password hashes and hashed refresh tokens through
  nested `include: { user: true }` Prisma queries (farmers, arrivals, sales,
  payments, orders, documents, reports, quality, diary, voice-commands all
  had this). Use `safeUserSelect` from `utils/safe-select.ts` for any new
  nested user include.
- Added a stricter rate limiter on `/auth/*` (20 req/15min) to slow down
  credential stuffing; the global limiter (300 req/15min) was too loose for
  auth endpoints specifically.
- Unexpected 500s are now logged server-side (`console.error`) — previously
  they vanished entirely once returned to the client.
- Added Prisma `P2002` (unique constraint) handling → clean 409 instead of a
  raw 500 with a leaked SQL-ish message.
- Added root `.gitignore` (previously absent — `node_modules/`, `dist/`,
  and `.env` were all one `git add .` away from being committed) and
  replaced the realistic-looking `.env.example` DB placeholder
  (`root:password`) with an obviously-fake one.
- `vite.config.ts` now sets `strictPort: true`. Previously, if port 5173
  was already occupied by a stale dev server, Vite silently moved to 5174
  while the API's `CORS_ORIGIN` stayed pinned to 5173 — every request then
  failed client-side with an opaque "Failed to fetch" and nothing showed up
  in the API logs. This was one of the two root causes behind "login/signup
  don't work."

## 9. Known gaps not fixed in this pass — needs a product decision

These were found during the audit but need a design decision rather than a
one-line fix, so they were left as-is:

- **No automated tests** (`apps/api/tests` is empty, no `test` script, no
  frontend test setup). Start with the auth flow and tenant-isolation.
- **No CI/Dockerfile.** No defined build/migrate pipeline for anything
  beyond a developer's laptop.
- **`forgotPassword` is a stub** (`auth.service.ts`) — it accepts a request
  and returns `{ accepted: true }` without sending an SMS/email or issuing a
  reset token. There's no working "forgot password" for end users today.
- **JWT tokens stored in `localStorage`** on the frontend, which is
  readable by any injected script (XSS). An httpOnly-cookie-based session
  is more resistant but requires reworking `lib/api.ts` and CORS
  credentials handling — a real refactor, not a patch.
- **`JWT_REFRESH_SECRET` doubles as the AES-256-GCM key** for encrypting
  stored WhatsApp access tokens (`utils/crypto.ts`). Rotating the JWT
  secret — a normal incident-response step — silently breaks decryption of
  every stored WhatsApp credential. Needs its own `ENCRYPTION_KEY` env var.
- **No 401/refresh interceptor on the frontend** (`lib/api.ts`) — an
  expired access token just surfaces as a generic thrown error in whichever
  feature made the call, rather than transparently refreshing or redirecting
  to login.
- **Farmer/Buyer/Admin roles have no dashboard UI** — see the "Known gap"
  note in the Web architecture section above. Auth and API access work
  correctly for these roles; there's just nothing built for them to look
  at yet.
