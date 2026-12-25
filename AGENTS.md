# StudentSaathi: rules for the coding agent

Exam-prep portal for SSC, Banking and Railway aspirants. Read `docs/DESIGN.md` for what to build and
`docs/PLAN.md` for the order. Work on one phase at a time and stop when its checks pass.

## Stack (do not substitute)
- Next.js 16 App Router, TypeScript strict, Tailwind CSS, npm. Hosted on Vercel.
- Supabase: Postgres, Auth, Storage, through `@supabase/supabase-js` and `@supabase/ssr`.
- `zod` for input validation, `papaparse` for CSV. Ask before adding any other dependency.
- Next.js 16 uses `src/proxy.ts`, not `middleware.ts`. Look up current Next.js and `@supabase/ssr` docs
  before writing auth, cookie or caching code; do not rely on memory.

## Database
- `supabase/migrations/0001_init.sql` is tested and is the source of truth. Do not edit it, and do not
  recreate its logic in TypeScript. Schema changes go in a new numbered migration; explain them first.
- Scoring, timing and locking live in database functions. The app calls them with `supabase.rpc()`.
- Never disable RLS or loosen a policy to make an error go away.

## Security
- `SUPABASE_SECRET_KEY` bypasses all permissions. Use it only in `src/lib/supabase/admin.ts`, which starts
  with `import "server-only"`, and only for: creating a student account, admin password reset.
- Everything else uses the signed-in user's client, so RLS applies.
- `proxy.ts` only refreshes sessions and redirects. Every admin layout and server action must also call
  `requireAdmin()`; every student one, `requireUser()`.
- Never read the role from user metadata. Read `profiles.role`.
- Never commit `.env.local`. Keep `.env.example` up to date with names only.

## Code
- Server Components by default; `"use client"` only where there is interaction.
- Validate every server action's input with zod. Show friendly messages, never raw database errors.
- Pick `_en` / `_hi` fields through one helper, `localized(row, "title", lang)`.
- Store times in UTC; display in `Asia/Kolkata`.
- Render user and admin text as plain text (`whitespace-pre-line`), never with `dangerouslySetInnerHTML`.
- Mobile first: check every page at 360 px wide.
- Before calling a phase done, run `npm run lint`, `npx tsc --noEmit` and `npm run build`.
- Commit after each phase. Do not push unless the user asks.
