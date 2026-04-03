# NEXUS — AI Safety Certification Portal

A full-stack web portal for the **National AI Safety Certification Authority (NASCA)** that lets AI developers and research organisations submit AI safety certification requests, and lets NASCA officers review, evaluate, and issue official safety certificates.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL 16 |
| ORM | Prisma 7 |
| Auth | JWT (jose) — access 30 min / refresh 7 days |
| Email | Nodemailer |
| PDF | Puppeteer |
| Charts | Recharts |
| Rich text | Tiptap |
| Toasts | Sonner |
| Forms | React Hook Form + Zod |
| Tests | Vitest |
| CI | GitHub Actions |

---

## Roles

| Code | Role |
|---|---|
| R001 | Super Admin |
| R002 | Admin |
| R003 | Receiver |
| R004 | Approver |
| R005 | Submitter (Applicant) |

---

## Getting Started (Development)

### Prerequisites
- Node.js 20+
- Docker Desktop

### 1. Start the database

```bash
docker compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Minimum required:
```env
DATABASE_URL=postgresql://arir_user:arir_pass@localhost:5432/arir_development
JWT_SECRET=your_secret_here
REFRESH_SECRET=your_refresh_secret_here
```

### 4. Migrate and seed the database

```bash
npm run db:migrate
npm run db:seed
```

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Default super admin credentials (from seed):
- **Username:** `superadmin`
- **Password:** `Admin@1234`

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm test` | Run unit tests |
| `npm run test:coverage` | Unit tests with coverage report |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed initial data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset and re-seed database |

---

## Production Deployment (Docker)

### 1. Configure environment

```bash
cp .env.production.example .env.production
# Fill in all values in .env.production
```

### 2. Build and start

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

### 3. Run migrations

```bash
docker exec arir-app-prod npx prisma migrate deploy
docker exec arir-app-prod npx prisma db seed
```

---

## Project Structure

```
src/
  app/
    (auth)/          # Sign-in, sign-up, OTP pages
    (dashboard)/     # Protected dashboard for all roles
    api/v1/          # REST API routes
    rulings/         # Public Certificate Registry page
    instructions/    # Public how-to-apply page
  components/
    layout/          # Sidebar, Topbar
    ui/              # Shared UI components
  hooks/             # SWR hooks (useNotifications, etc.)
  lib/               # db, jwt, mailer, otp, working-days, ruling-number
  middleware.ts      # JWT auth middleware
prisma/
  schema.prisma
  migrations/
  seed.ts
tests/
  unit/              # Vitest unit tests
  phase2.http        # VS Code REST Client integration tests (T01–T72)
.github/workflows/
  ci.yml             # TypeScript check + unit tests on push
```

---

## Development Phases

| Phase | Scope | Status |
|---|---|---|
| 1 | Auth, users, JWT | ✅ Complete |
| 2 | Application CRUD | ✅ Complete |
| 3 | Receiver queue | ✅ Complete |
| 4 | Approver core | ✅ Complete |
| 5 | State machine, safety certificates | ✅ Complete |
| 6 | Admin panel | ✅ Complete |
| 7 | Files, PDF, reports, notifications, email templates | ✅ Complete |
| 8 | Polish, testing, deployment | ✅ Complete |

---

## License

Internal — National AI Safety Certification Authority (NASCA). All rights reserved.
