# ARDS Original vs. Arir Development — Design Differences

| # | Area | Original ARDS | Our Project | Reason |
|---|------|--------------|-------------|--------|
| 1 | **Architecture** | Separate Angular 16 frontend + Hapi.js backend API (2 repos) | Single Next.js 15 monolith (1 repo, API routes + pages) | Simpler to develop and deploy |
| 2 | **Sidebar menu** | Stored in database, fetched per role at runtime | Hardcoded in `Sidebar.tsx`, filtered by `roleCode` | Simpler; most Next.js apps do this |
| 3 | **Status values** | Human-readable strings: `"Waiting For Approval"`, `"Document Required"` | SCREAMING_SNAKE_CASE: `"FOR_APPROVAL"`, `"DOCUMENT_REQUIRED"` | Safer for code comparisons, no typo risk |
| 4 | **Timeline / audit trail** | PostgreSQL stored procedures (`populate_application_accept_timeline()`, etc.) | App-level `ApplicationHistory` inserts in route handlers | Avoids DB-side logic, easier to debug |
| 5 | **Ruling number** | Auto-generated server-side on approval | Must be provided by approver in the request body | Gives approvers explicit control over ruling numbers |
| 6 | **Email templates** | Stored in database, managed by admin UI | Inline HTML strings inside route handlers | Simpler now; Phase 6 will add DB templates |
| 7 | **ORM / DB access** | Raw SQL via `pg` (no ORM) | Prisma 7 with `@prisma/adapter-pg` | Type safety, auto-migration, IDE autocomplete |
| 8 | **Auth token storage** | HTTP-only cookies only | localStorage (for API header auth) + HTTP-only cookies (for middleware) | Both are needed — cookies for page navigation, localStorage for `fetch()` calls |
| 9 | **userId format** | Manually assigned by admin | Auto-generated on registration: `emailLocalPart_base36timestamp` | Applicants self-register so an auto-ID is needed |
| 10 | **Role codes** | Likely numeric IDs | `R001`–`R005` string codes | More readable in JWT payloads and logs |
| 11 | **File uploads** | Stored path in DB, files on server disk | Same approach — UUID filenames in `uploads/`, path in DB | No change here |
| 12 | **OTP** | Stored in DB with expiry | Same approach | No change |

---

**Summary:** Most changes are either simplifications (monolith vs. two repos, Prisma vs. raw SQL, inline emails vs. DB templates) or safety improvements (snake_case status values, typed ORM). Nothing that changes the core business logic — the state machine, roles, and workflows are all faithful to the original.
