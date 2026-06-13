# TrackerOne Requirements Tracker

A requirements tracking dashboard for managing product features, team assignments, and progress analytics, with built-in authentication and role-based access control.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/dashboard run dev` — run the dashboard web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required secret: `SESSION_SECRET` — signs session cookies (a dev fallback is used in development; the server throws on startup in production if unset)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter routing, TanStack Query, shadcn/ui
- API: Express 5, express-session + connect-pg-simple (Postgres-backed sessions)
- DB: PostgreSQL + Drizzle ORM
- Auth: built-in username/password with bcryptjs hashing (no third-party auth provider)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- DB schema: `lib/db/src/schema/` — `app_users.ts` (users + role enum), `session.ts` (session store table), plus feature/team tables; all re-exported from `schema/index.ts`
- API contract (source of truth): `lib/api-spec/openapi.yaml` — regenerate clients with the codegen command after edits
- Generated API client + React Query hooks: `lib/api-client-react/src/` (`ApiError` is re-exported from the package index)
- Backend auth: `artifacts/api-server/src/auth/` (password hashing, session config, requireAuth/requireRole middleware, superadmin seed) and `src/routes/{auth,admin}.ts`
- Frontend auth: `artifacts/dashboard/src/lib/auth-context.tsx`, `src/pages/{login,force-change-password,settings,admin-users}.tsx`; gating + routing in `src/App.tsx`

## Architecture decisions

- Auth is built in (username/password) — no Clerk or external auth provider.
- Two roles: `superadmin` (full access, including user management at `/admin/users`) and `user`.
- Sessions are stored in Postgres (`session` table) via connect-pg-simple; the browser client sends cookies with `credentials: "include"`.
- A default superadmin (`superadmin` / `admin123`) is seeded idempotently on server start and is NOT forced to change its password. Admin-created users (email as username + temp password) ARE forced to change password on first login (`mustChangePassword` flag).
- `lib/api-client-react` is consumed by the dashboard via TS project references — after editing its `src`, rebuild declarations with `pnpm exec tsc -b lib/api-client-react/tsconfig.json` or the dashboard typecheck will see stale `dist/*.d.ts`.

## Product

- Sign in with username/password; first-time admin-created users set their own password before entering the app.
- Dashboard, Tracker, and Team views for requirements tracking.
- Account settings: any user can change their own password.
- User management (superadmin only): create users, assign roles, reset passwords (forces change), activate/deactivate, and delete accounts.
- Excel Import & Export (superadmin only) at `/admin/import`: upload an `.xlsx` feature matrix, review/edit the heuristic column→field mapping (confidence + amber flags), run an idempotent upsert (keyed on a per-row source key) with live progress, view import history, and export the full dataset back to `.xlsx`.

## User preferences

- The default superadmin must not be forced to change its password on first login (it can change it later from account settings).

## Gotchas

- After editing `lib/api-spec/openapi.yaml`, run the codegen command. After editing `lib/api-client-react/src`, rebuild its declarations (`tsc -b`) before typechecking the dashboard.
- Unused Clerk secrets (`CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`) may still exist in the Secrets store; they are no longer referenced and can be removed manually from the Secrets tab.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
