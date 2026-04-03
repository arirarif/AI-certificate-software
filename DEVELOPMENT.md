# Arir Development — Advance Ruling System
### Technical Specification & Developer Handbook
**Last Updated:** 2026-04-03 · **Current Phase:** Phase 2 Complete ✅

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Local Development Setup](#4-local-development-setup)
5. [Environment Variables](#5-environment-variables)
6. [Database Schema](#6-database-schema)
7. [Authentication & Authorization](#7-authentication--authorization)
8. [API Reference — Phase 1 & 2](#8-api-reference--phase-1--2)
9. [Frontend Structure](#9-frontend-structure)
10. [Roles & Navigation](#10-roles--navigation)
11. [Development Phases](#11-development-phases)
12. [How to Test (Phase 1 & 2)](#12-how-to-test-phase-1--2)
13. [Commit History](#13-commit-history)

---

## 1. Project Overview

**Arir Development** is a full-stack port of a live government **Advance Ruling System (ARDS)** originally built with Angular 16 + Hapi.js. The new version is a unified Next.js 15 monolith — one codebase for both frontend and backend API.

The system allows **Applicants** to submit advance ruling requests, **Receivers** to process them, and **Approvers** to issue rulings. Admins manage users and configuration.

### What "Advance Ruling" means
A taxpayer (applicant) submits a formal legal question to the tax authority about how a specific transaction will be taxed **before** the transaction happens. The authority issues a binding ruling. This system manages the entire lifecycle of that process.

---

## 2. System Architecture

```
Browser
  │
  ├── GET  /sign-in            →  Next.js page (React, client-side form)
  ├── GET  /dashboard/*        →  Next.js page (React, AuthProvider reads localStorage)
  │
  └── POST /api/v1/auth/*      →  Next.js Route Handler (server-side Node.js)
          │
          ├── src/lib/db.ts    →  Prisma Client singleton (PostgreSQL via PrismaPg adapter)
          ├── src/lib/jwt.ts   →  jose: sign / verify JWT tokens
          ├── src/lib/api.ts   →  Response envelope helpers + requireAuth / requireRole
          └── src/lib/otp.ts   →  OTP generation, expiry, brute-force protection

PostgreSQL 16
  └── Docker container: arir-db (port 5432)
      └── Database: arir_development
          └── 18 tables (Prisma migration: 20260402180822_init)
```

### Request lifecycle (authenticated API call)

```
Client                         Next.js Route Handler
  │                                   │
  │── POST /api/v1/users/profile ──►  │
  │   Authorization: Bearer <jwt>     │
  │                                   ├─ requireAuth(req)
  │                                   │    └─ verifyAccessToken(token)  [jose]
  │                                   │         └─ returns JwtPayload | null
  │                                   │
  │                                   ├─ db.registration.findFirst(...)  [Prisma]
  │                                   │    └─ PrismaPg adapter → PostgreSQL TCP
  │                                   │
  │◄── { success, code, data } ───────│
```

---

## 3. Tech Stack

### Runtime & Framework

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| Framework | Next.js | 15.x | App Router, `src/` dir, `@/*` alias |
| Language | TypeScript | 5.x | Strict mode, zero-error policy |
| Runtime | Node.js | 20 LTS | |
| React | React | 19.x | |

### Database

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| Database | PostgreSQL | 16 | Docker container `arir-db` |
| ORM | Prisma | **7.6.0** | Driver adapter model (see quirks below) |
| DB Adapter | `@prisma/adapter-pg` | 7.6.0 | Required in Prisma 7 — passed to `PrismaClient({ adapter })` |
| Config | `prisma.config.ts` | — | Replaces `schema.prisma` datasource url in Prisma 7 |

### Authentication

| Layer | Technology | Notes |
|-------|-----------|-------|
| JWT | `jose` | HS256, access token 30m, refresh token 7d |
| Password hashing | `bcryptjs` | Cost factor 12 |
| Token storage | `localStorage` (client) | `access_token` + `refresh_token` keys |
| Token transport | `Authorization: Bearer <token>` header | On every protected API call |

### Frontend

| Layer | Technology | Notes |
|-------|-----------|-------|
| UI Components | `shadcn/ui` + Radix UI | Headless, accessible |
| CSS | Tailwind CSS v3 | |
| Forms | `react-hook-form` + `zod` | Shared schemas client & server |
| Icons | `lucide-react` | |
| Theme | `next-themes` | Dark / Light toggle |
| Toasts | `sonner` | |

---

## 4. Local Development Setup

### Prerequisites

- Node.js 20+
- Docker Desktop (running)
- Git

### First-time setup

```bash
# 1. Clone and install
cd arir-development
npm install

# 2. Create .env file (copy from example)
cp .env.example .env
# Then edit .env — fill in AUTH_SECRET (any random string ≥ 32 chars)

# 3. Start the database container
docker compose up -d db

# 4. Run database migrations (creates all 18 tables)
npm run db:migrate

# 5. Seed initial data
npm run db:seed

# 6. Start the dev server
npm run dev
```

App is now running at **http://localhost:3000**

### Useful commands

```bash
npm run dev          # Start Next.js dev server (port 3000)
npm run db:migrate   # Run pending Prisma migrations
npm run db:seed      # Seed roles, offices, super admin, templates
npm run db:studio    # Open Prisma Studio (visual DB browser) at port 5555
npm run db:reset     # ⚠️  DROP all tables + re-migrate + re-seed (destructive)
npm run build        # Production build
npx tsc --noEmit     # TypeScript check (should always be 0 errors)
```

### Docker commands

```bash
docker compose up -d db      # Start DB container in background
docker compose down          # Stop all containers
docker compose logs db       # View DB logs
docker ps                    # List running containers
```

---

## 5. Environment Variables

File: `.env` (not committed to git)

```env
# PostgreSQL connection string
DATABASE_URL="postgresql://arir_user:arir_pass@localhost:5432/arir_development"

# JWT signing secret — must be ≥ 32 random characters
# Generate one: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
AUTH_SECRET="your-secret-here"

# App URL (used for redirects)
NEXTAUTH_URL="http://localhost:3000"

# Node environment
NODE_ENV="development"
```

> **Security note:** `AUTH_SECRET` is used to sign **both** access and refresh JWTs.
> The refresh secret is derived as `AUTH_SECRET + "_refresh"`.
> Never commit real secrets to git.

---

## 6. Database Schema

18 tables, all created by migration `20260402180822_init`.

### Entity Relationship (simplified)

```
Role ──< Login ──< Registration
              │
              ├──< LoginLog
              ├──< Otp
              └──< Notification

Office ──< Registration
Office ──< Application

Application ──< ApplicationHistory
Application ──< Hearing
Application ──1── Ruling

CalendarYear ──< Calendar

MessageTemplate    (standalone — email template store)
MetaProperty       (standalone — system config key/value)
EmailLog           (standalone — email audit trail)
ActivityLog        (standalone — user action audit trail)
FileSequence       (standalone — auto-increment file numbers per year)
```

### Key tables

#### `login` — credentials
| Column | Type | Notes |
|--------|------|-------|
| `oid` | UUID PK | Prisma field: `id` |
| `user_id` | varchar | Unique login handle (e.g. `superadmin`) |
| `password` | varchar | bcrypt hash |
| `status` | varchar | `active` \| `inactive` |
| `role_oid` | UUID FK | → `role.oid` |

#### `registration` — user profiles
| Column | Type | Notes |
|--------|------|-------|
| `oid` | UUID PK | |
| `login_oid` | UUID FK | → `login.oid` (1-to-1) |
| `name` | varchar | Display name |
| `email` | varchar | Email address (also used for OTP) |
| `mobile_number` | varchar | |
| `designation` | varchar | |
| `office_oid` | UUID FK | → `office.oid` (nullable for applicants) |

#### `otp` — one-time passwords
| Column | Type | Notes |
|--------|------|-------|
| `oid` | UUID PK | Returned as `otpId` to client |
| `email` | varchar | Recipient email |
| `code` | varchar | 6-digit CSPRNG number |
| `type` | varchar | `registration` \| `password_reset` \| `change_password` \| `profile_update` |
| `status` | varchar | `active` → `verified` → `used` \| `expired` |
| `attempts` | int | Max 5 — auto-expires on exceed |
| `expires_at` | timestamp | now + 10 minutes |

#### `notification`
| Column | Type | Notes |
|--------|------|-------|
| `is_marked` | varchar | `"Yes"` \| `"No"` ← string, not boolean |

> **⚠️ Gotcha:** `is_marked` is stored as `"Yes"/"No"` string, not a boolean. This is the original system's convention preserved in the schema.

### Prisma 7 quirks (resolved — for reference)

These tripped us up and took multiple iterations to fix. Documented here so you don't repeat them:

| Problem | Old (wrong) way | Correct way |
|---------|----------------|-------------|
| DB URL config | `url = env("DATABASE_URL")` in `schema.prisma` | `datasource.url` in `prisma.config.ts` |
| `PrismaClient` | `new PrismaClient()` | `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })` |
| Seed command | `package.json prisma.seed` | `migrations.seed` in `prisma.config.ts` |
| `.env` loading | Prisma CLI auto-loads | Must call `dotenv.config()` manually in `prisma.config.ts` |
| `earlyAccess` | `defineConfig({ earlyAccess: true })` | Remove — not a valid property in 7.x |
| Prisma JS field names | Use DB column name `oid` | Use Prisma model field name `id` (mapped from `oid`) |

---

## 7. Authentication & Authorization

### Flow diagram

```
Sign In
  │
  ├─ POST /api/v1/auth/signin
  │     body: { user_id, password }
  │     ↓
  │     bcrypt.compare(password, hash)
  │     ↓
  │     signAccessToken()  → "eyJ..." (30 min)
  │     signRefreshToken() → "eyJ..." (7 days)
  │     ↓
  │     INSERT login_log row
  │     ↓
  │     response: { access_token, refresh_token, role_code, role_name }
  │
  │  Client stores both tokens in localStorage
  │
Protected API call
  │
  ├─ GET /api/v1/users/me
  │     header: Authorization: Bearer <access_token>
  │     ↓
  │     requireAuth(req) → JwtPayload { sub, userId, roleCode, roleName, name, email }
  │     ↓
  │     handler logic
  │
Token expired (401)
  │
  ├─ POST /api/v1/auth/refresh
  │     body: { refresh_token }
  │     ↓
  │     verifyRefreshToken() → new access_token
  │     ↓
  │     AuthProvider auto-retries failed request
```

### JWT payload structure

```typescript
interface JwtPayload {
  sub: string;       // login.id  (UUID — primary key of login table)
  userId: string;    // login.userId  (e.g. "superadmin", human-readable)
  roleCode: string;  // "R001" | "R002" | "R003" | "R004" | "R005"
  roleName: string;  // "Super Admin" | "Admin" | "Receiver" | "Approver" | "Applicant"
  name: string;      // registration.name
  email: string;     // registration.email
}
```

### Middleware route protection (`src/middleware.ts`)

The Next.js middleware runs **on the server before any page renders**. It:
1. Allows all `/api/*` through (API routes handle their own auth)
2. Allows public pages: `/`, `/sign-in`, `/sign-up`, `/forgot-password`, etc.
3. Reads `access_token` from cookie or `Authorization` header
4. If token invalid/missing → redirect to `/sign-in`
5. Role-based path locks: `/dashboard/admin/*` only for R001/R002, etc.

### Role codes

| Code | Name | Dashboard entry point |
|------|------|-----------------------|
| R001 | Super Admin | `/dashboard/admin/users` |
| R002 | Admin | `/dashboard/admin/users` |
| R003 | Receiver | `/dashboard/receiver/new` |
| R004 | Approver | `/dashboard/approver/queue` |
| R005 | Applicant | `/dashboard/applications` |

### Helper functions (`src/lib/api.ts`)

```typescript
// Use inside any Route Handler:
const session = await requireAuth(req);
if ("status" in session) return session; // returns 401 if not authenticated

const session = await requireRole(req, ["R001", "R002"]);
if ("status" in session) return session; // returns 403 if wrong role
```

---

## 8. API Reference — Phase 1 & 2

All responses use this envelope:

```json
{
  "success": true,
  "code": 200,
  "message": "Human-readable string",
  "data": { ... }
}
```

### Authentication module

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/v1/auth/signin` | ❌ | Sign in with userId + password. Returns `access_token` + `refresh_token`. |
| `GET` | `/api/v1/auth/signout` | ✅ | Marks login_log status = Signout. |
| `POST` | `/api/v1/auth/refresh` | ❌ | Exchange refresh token for new access token. |
| `POST` | `/api/v1/auth/send-otp` | ❌ | Send 6-digit OTP to email. Returns `{ otpId }`. Types: `registration`, `password_reset`. |
| `POST` | `/api/v1/auth/verify-otp` | ❌ | Verify OTP code. Body: `{ otpId, otp }`. Max 5 attempts. |
| `POST` | `/api/v1/auth/set-password` | ❌ | Set new password after forgot-password OTP verified. Body: `{ otpId, newPassword }`. |

### Registration module

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/v1/registration` | ❌ | Create applicant account. After OTP verified. |
| `POST` | `/api/v1/registration/check` | ❌ | Check if email already registered. Body: `{ email }`. |

### User module

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/v1/users/me` | ✅ | Own profile (registration row + office). |
| `GET` | `/api/v1/users/info` | ✅ | Full profile + role + notifications + unread count. |
| `POST` | `/api/v1/users/verify-password` | ✅ | Confirm current password. Body: `{ password }`. |
| `GET` | `/api/v1/users/profile` | ✅ | Own profile (same as `/me`). |
| `PATCH` | `/api/v1/users/profile` | ✅ | Update name, mobile, designation. |
| `POST` | `/api/v1/users/send-otp` | ✅ | Send OTP for authenticated action. Types: `profile_update`, `change_password`. |
| `POST` | `/api/v1/users/change-password` | ✅ | Change password (requires verified OTP). Body: `{ otpId, newPassword }`. |
| `GET` | `/api/v1/users/notifications` | ✅ | Paginated notifications. Query: `?page=1&limit=10`. |
| `POST` | `/api/v1/users/notifications/read` | ✅ | Mark single notification read. Body: `{ id }`. |
| `POST` | `/api/v1/users/notifications/read-all` | ✅ | Mark all notifications read. |

### Password rules

```
Minimum 8 characters
At least one UPPERCASE letter
At least one lowercase letter
At least one number (0-9)
At least one special character: @ $ ! % * ? & # ^
```

---

## 9. Frontend Structure

```
src/
├── app/
│   ├── (auth)/                   # Auth layout group (centered, no sidebar)
│   │   ├── layout.tsx            # Centered wrapper
│   │   └── sign-in/page.tsx      # Sign-in form (react-hook-form + zod)
│   │
│   ├── (dashboard)/              # Dashboard layout group (sidebar + topbar)
│   │   ├── layout.tsx            # AuthProvider + Sidebar + Topbar shell
│   │   ├── dashboard/page.tsx    # Role-based redirect (no UI)
│   │   ├── profile/page.tsx      # View + edit own profile
│   │   └── change-password/page.tsx  # 3-step password change flow
│   │
│   ├── (public)/                 # Public pages (future: rulings, instructions)
│   │
│   └── api/v1/                   # All Route Handlers
│       ├── auth/                 # signin, signout, refresh, send-otp, verify-otp, set-password
│       ├── registration/         # POST /, POST /check
│       └── users/                # me, info, verify-password, profile, send-otp,
│                                 # change-password, notifications, notifications/read,
│                                 # notifications/read-all
│
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx           # Role-aware navigation (20 items, filtered by roleCode)
│   │   └── Topbar.tsx            # Theme toggle, notification bell, user badge, sign out
│   ├── profile/
│   │   ├── ProfileForm.tsx       # Edit name / mobile / designation
│   │   └── ChangePasswordForm.tsx  # 3-step: verify pw → OTP → new pw
│   └── ui/                       # shadcn/ui primitives (button, input, label, select, etc.)
│
├── lib/
│   ├── db.ts      # Prisma singleton (global, prevents hot-reload duplicates)
│   ├── jwt.ts     # signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken
│   ├── api.ts     # ok(), badRequest(), unauthorized(), requireAuth(), requireRole()
│   └── otp.ts     # createOtp(), verifyOtp(), generateOtp()
│
├── providers/
│   ├── AuthProvider.tsx   # React context: session, notifications, signOut, loading
│   └── ThemeProvider.tsx  # next-themes wrapper
│
├── types/
│   └── index.ts   # UserSession, Notification interfaces
│
└── middleware.ts  # Server-side route protection + role-based redirects
```

### AuthProvider — how client auth works

```
Component mounts
  │
  ├─ Read access_token from localStorage
  ├─ GET /api/v1/users/info  (Authorization: Bearer <token>)
  │
  ├─ 200 → set session state → render children
  └─ 401 → redirect to /sign-in

useAuth() hook returns:
  { session, notifications, unreadCount, loading, signOut, refreshNotifications }
```

---

## 10. Roles & Navigation

### Sidebar navigation by role

| Nav Item | R001 Super Admin | R002 Admin | R003 Receiver | R004 Approver | R005 Applicant |
|----------|:---:|:---:|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ |
| User Management | ✅ | ✅ | — | — | — |
| Offices | ✅ | ✅ | — | — | — |
| Calendar | ✅ | ✅ | — | — | — |
| Email Templates | ✅ | ✅ | — | — | — |
| New Submission Queue | — | — | ✅ | — | — |
| Received Applications | — | — | ✅ | — | — |
| Approval Queue | — | — | — | ✅ | — |
| Approved Applications | — | — | — | ✅ | — |
| My Applications | — | — | — | — | ✅ |
| New Application | — | — | — | — | ✅ |
| Profile | ✅ | ✅ | ✅ | ✅ | ✅ |
| Change Password | ✅ | ✅ | ✅ | ✅ | ✅ |

### Role badge colors (Topbar)

| Role | Color |
|------|-------|
| Super Admin | Red |
| Admin | Orange |
| Receiver | Blue |
| Approver | Purple |
| Applicant | Green |

---

## 11. Development Phases

**Total: 40 Sections across 8 Phases (5 sections per batch)**

| Phase | Sections | Theme | Status |
|-------|----------|-------|--------|
| **1** | 01–05 | Foundation: env, DB, auth, layout, profile | ✅ **Complete** |
| 2 | 06–10 | Applicant: registration flow, sign-up UI, create application | 🔒 Next |
| 3 | 11–15 | Receiver: queue, accept, request docs, send for approval | 🔒 |
| 4 | 16–20 | Approver core: queue, approve, reject, pending | 🔒 |
| 5 | 21–25 | Approver advanced: hearing, ruling, state machine | 🔒 |
| 6 | 26–30 | Admin: user management, offices, calendar, templates | 🔒 |
| 7 | 31–35 | Files, PDF, reports, notifications, activity log | 🔒 |
| 8 | 36–40 | Review flow, public rulings, testing, CI/CD, deployment | 🔒 |

### Phase 1 section detail

| Section | Description | Commit | Status |
|---------|-------------|--------|--------|
| 01 | Environment & project scaffold | `feat: initial commit` | ✅ |
| 02 | PostgreSQL schema (18 tables) + Prisma migration + seed | `feat(s02): full prisma schema...` | ✅ |
| 03 | Auth infrastructure (JWT, OTP, all auth/user API routes, middleware) | `feat(s03): auth infrastructure...` | ✅ |
| 04 | Layout shell (Sidebar, Topbar, dashboard layout, sign-in page, AuthProvider) | `feat(s04): layout shell...` | ✅ |
| 05 | User profile, change-password, notifications (API + UI pages) | `feat(s05): user profile...` | ✅ |

### Phase 2 section detail ✅

| Section | Description | Commit | Status |
|---------|-------------|--------|--------|
| 06 | Applicant registration — sign-up (name/email/mobile/password), OTP verify, forgot-password, new-password | `feat(s06): 1ceaff8` | ✅ |
| 07 | Application CRUD API (GET list/detail, POST create draft, PATCH update, submit, withdraw) + 4-step create wizard | `feat(s07): d720f98` | ✅ |
| 08 | Application list page (tabbed status filter, pagination), detail page (full fields + activity sidebar), StatusBadge, ActivityTimeline | `feat(s08): 6bfba0b` | ✅ |
| 09 | File upload API (multipart, 10 MB, PDF/JPEG/PNG/DOC/DOCX, UUID filenames), DocumentUploader component, resubmit route | `feat(s09): 5995038` | ✅ |
| 10 | Review request route (APPROVED\|REJECTED → REVIEW, stores reviewCause) + review request page | `feat(s10): 08f0e32` | ✅ |

### Phase 3 — Receiver Queue (next)

- Section 11: Receiver dashboard — inbox of Submitted applications, accept/reject/request-docs actions
- Section 12: Document requirement flow — request docs, receive docs, send for approval
- Section 13: Receiver search, filters, bulk status update
- Section 14: Email notification integration (nodemailer / custom SMTP)
- Section 15: Receiver audit trail & reports

---

## 12. How to Test (Phase 1 & 2)

### Step 1 — Verify the system starts

```bash
# Terminal 1: DB must be running
docker ps | grep arir-db
# Should show: arir-db ... Up

# Terminal 2: Dev server
npm run dev
# Should show: ✓ Ready at http://localhost:3000
```

### Step 2 — Open the sign-in page

Visit **http://localhost:3000/sign-in**

You should see the sign-in form with:
- User ID field
- Password field (with show/hide toggle)
- Sign In button

### Step 3 — Sign in as Super Admin

```
User ID:   superadmin
Password:  Admin@1234
```

After sign in:
- Browser redirects to `/dashboard/admin/users` (Super Admin home)
- Sidebar shows: User Management, Offices, Calendar, Email Templates
- Topbar shows: your name "Super Administrator", red "Super Admin" badge
- Theme toggle (sun/moon icon) in topbar works

### Step 4 — Test profile page

Visit `/dashboard/profile`

You should see:
- Read-only section: User ID, Email, Role, Office
- Editable form: Full Name, Mobile Number, Designation
- "Save Changes" button → shows toast notification on success

### Step 5 — Test change password page

Visit `/dashboard/change-password`

3-step flow:
1. Enter current password → `Admin@1234` → click Continue
2. Check dev server terminal for OTP code: `[OTP] change_password for superadmin@...: 123456`
3. Enter the 6-digit code → click Verify OTP
4. Enter new password (must meet complexity rules) → click Change Password

### Step 6 — Test via API directly (curl / Postman)

**Sign in:**
```bash
curl -s -X POST http://localhost:3000/api/v1/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"user_id":"superadmin","password":"Admin@1234"}' | jq
```

Expected response:
```json
{
  "success": true,
  "code": 200,
  "message": "Sign in successful",
  "data": {
    "access_token": "eyJ...",
    "refresh_token": "eyJ...",
    "role_code": "R001",
    "role_name": "Super Admin"
  }
}
```

**Get own profile (replace TOKEN with access_token from above):**
```bash
curl -s http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer TOKEN" | jq
```

**Send OTP (change password):**
```bash
curl -s -X POST http://localhost:3000/api/v1/users/send-otp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"type":"change_password"}' | jq
# OTP code printed in dev server terminal
```

### Step 7 — Inspect the database (optional)

```bash
npm run db:studio
# Opens at http://localhost:5555
```

Browse tables: `login`, `registration`, `role`, `otp`, `login_log` to see what the seed + sign-in created.

### Step 8 — TypeScript sanity check

```bash
npx tsc --noEmit
# Should output nothing (zero errors)
```

---

## 13. Commit History

| Hash | Message | Phase | Section |
|------|---------|-------|---------|
| `08f0e32` | `feat(s10): review request route + UI` | 2 | 10 |
| `5995038` | `feat(s09): file upload API + DocumentUploader + resubmit route` | 2 | 09 |
| `6bfba0b` | `feat(s08): application list/detail pages + StatusBadge + ActivityTimeline` | 2 | 08 |
| `d720f98` | `feat(s07): application CRUD API (create/update/submit/withdraw) + create wizard` | 2 | 07 |
| `1ceaff8` | `feat(s06): applicant registration flow — sign-up, OTP verify, forgot/new password pages` | 2 | 06 |
| `5c32e16` | `feat(s05): user profile, change-password, notifications API routes + UI pages` | 1 | 05 |
| *(prev)* | `feat(s04): layout shell — sidebar, topbar, dashboard layout, sign-in page, auth provider` | 1 | 04 |
| *(prev)* | `feat(s03): auth infrastructure — JWT, OTP, signin/signout/refresh, registration, middleware` | 1 | 03 |
| *(prev)* | `feat(s02): full prisma schema (18 tables), migration init, seed data` | 1 | 02 |
| *(prev)* | `feat: initial commit` | 1 | 01 |

---

*This file is updated automatically at the end of each completed phase.*
