# Development plan for Antigravity

Give Antigravity one phase at a time:

> Read AGENTS.md, docs/DESIGN.md and docs/PLAN.md. Do Phase N only. Show me your plan first. When finished,
> run every check listed for that phase and report the result of each.

Test the checks yourself before moving on.

## Before Phase 1 (you, by hand)
1. Create a Supabase project. Choose the Mumbai region.
2. In the SQL Editor, paste and run `supabase/migrations/0001_init.sql`.
3. In Authentication settings, turn off **Allow new users to sign up**. Leave the Email provider on.
4. Create `.env.local` in this folder:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
CRON_SECRET=            # any long random text
```

Use the new `sb_publishable_` and `sb_secret_` keys, not the older `anon` and `service_role` ones.

## Phase 1: Foundation
- Scaffold Next.js in a temporary folder and move it here. Keep the existing `AGENTS.md`, `docs/` and `supabase/`.
- Confirm `.gitignore` covers `.env*` but not `.env.example`. Add `.env.example`.
- Supabase clients: `src/lib/supabase/client.ts`, `server.ts`, `admin.ts`. Database types in
  `src/lib/database.types.ts`, generated from the project.
- Helpers: `usernameToEmail`, `localized`, `formatIST`, `requireUser`, `requireAdmin`, error-code messages.
- Shared UI: button, input, card, badge, table, dialog, toast, empty state. A font that renders Hindi well
  (Noto Sans + Noto Sans Devanagari). Clean light theme, one accent colour.

Checks: app runs; lint, types and build pass; `git status` does not list `.env.local`.

## Phase 2: Accounts and landing page
- **First** confirm that Supabase accepts the `.invalid` internal email with `admin.createUser` followed by
  `signInWithPassword`. If not, stop and tell the user.
- Signup, login, logout, `proxy.ts`, and layouts for public, student and admin areas.
- Landing page. Published exams and notifications load from the database.
- Role redirect after login: admin to `/admin`, student to `/dashboard`.

Then make yourself admin: sign up normally, and run in the SQL Editor:
`update public.profiles set role = 'admin' where username = 'your_username';`

Checks: signup and login work; duplicate username and wrong password show clear messages; `Ravi` and `ravi`
are the same user; signed-out visit to `/dashboard` goes to login; a student opening `/admin` is refused.

## Phase 3: Admin content
- Exams, notifications and notes: list, create, edit, delete, publish. English and Hindi fields side by side.
- PDF upload with progress, 20 MB limit and clean-up as described in the design.
- Students page with password reset (`requireAdmin()`, then the secret-key client).

Checks: a PDF over 5 MB uploads on the deployed site as well as locally; a non-PDF is refused; deleting a
note deletes its file; a reset password works and the old one does not.

## Phase 4: Admin tests
- Test settings, question list, question form with image and a "Copy English to Hindi" button.
- CSV import with preview, template download, publish and unpublish.
- Disable controls the database would refuse, and say why.

Checks: the template imports with correct Hindi; a file with one bad row imports nothing and names the row;
an empty test cannot be published; a published test cannot gain questions.

## Phase 5: Test window
- Tests list, start and resume, test window, autosave, submit, result and review pages, as designed.

Checks:
- 4 questions, 2 marks each, 0.5 negative: 2 right, 1 wrong, 1 skipped scores 3.5 out of 8.
- Reload mid-test keeps answers and remaining time. Changing the device clock does not change the time left.
- Go offline, answer, come back online: the answer is saved.
- A 1-minute test submits itself. Closing the tab and returning later shows a scored result.
- Before submitting, no network response contains `correct_option`.
- Language toggle mid-test keeps the answers. Usable at 360 px.

## Phase 6: Student area and records
- Dashboard, notes, exams, notifications with unread count, results history, language preference.
- Admin records with filters, pagination and CSV export. In exports, prefix cells starting with
  `=`, `+`, `-` or `@` with an apostrophe so a spreadsheet does not run them (numeric columns excepted).

Checks: a student sees only their own results; an unpublished note disappears; unread count clears after
visiting; admin sees every attempt; negative scores export as numbers.

## Phase 7: Launch
- Cron: `vercel.json` calls `/api/cron/keep-alive` daily. The route checks
  `Authorization: Bearer <CRON_SECRET>`, then runs one small database query.
- Loading, error and not-found pages; page titles; favicon.
- You: push to GitHub, import the repository in Vercel, add the four environment variables, deploy.
  Set the Vercel function region to Mumbai (`bom1`) to match the database.

Checks: repeat the Phase 2 and 5 checks on the live site using a phone; the cron route returns 401 without
the secret; searching the browser's JavaScript files for `sb_secret_` finds nothing.
