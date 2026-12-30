# StudentSaathi: what was fixed and why

This document explains the problems found in December 2026: what went wrong, why it happened, what the code looked like before and after, and how to avoid the same mistake again. The code samples are shortened.

## Contents

1. [Steps needed to finish the security fixes](#1-steps-needed-to-finish-the-security-fixes)
2. [Background: how login works](#2-background-how-login-works)
3. [Redirect loop](#3-redirect-loop)
4. [Signing out](#4-signing-out)
5. [Slow pages](#5-slow-pages)
6. [Security](#6-security)
7. [What is still limited](#7-what-is-still-limited)
8. [Checklist for new features](#8-checklist-for-new-features)

---

## 1. Steps needed to finish the security fixes

The order matters. Run the migrations in the Supabase dashboard, under SQL Editor.

| Step | Action | If the order is wrong |
|---|---|---|
| 1 | Run `supabase/migrations/0005_admin_security.sql` | Without it, admin login shows "unavailable" |
| 2 | Push and deploy the code | |
| 3 | Check that admin login works and a student can submit a test | |
| 4 | Run `supabase/migrations/0006_protect_answers_and_scores.sql` | If run before step 2, tests stop working on the old code. Until it is run, answers and scores are **not protected** |

Admins have to sign in again after step 2.

**Optional: email confirmation.** Do these in order:

1. Add a custom SMTP (email) provider in Supabase. The built-in one only sends to your own team.
2. Add `https://your-site/auth/callback` to the redirect URLs in Supabase's authentication settings.
3. Set `REQUIRE_EMAIL_CONFIRMATION=true` where the site is hosted, then redeploy.

`CRON_SECRET` is needed again: the daily notice import (`/api/cron/notifications`) uses it.

---

## 2. Background: how login works

After a student logs in, the browser holds two tokens in a cookie:

| Token | Job | Lifetime |
|---|---|---|
| Access token | Sent with every request to prove who the student is | About 1 hour |
| Refresh token | Used only to get a new access token | Until the session is cancelled |

There are two ways to check a login:

- **`getClaims()`** checks the access token locally. It is fast, but does not know if the session was cancelled.
- **`getUser()`** asks Supabase. It is slower, but always knows.

Think of a ticket: the first checks that it is genuine and in date. The second phones the office to ask if it was cancelled.

`src/proxy.ts` runs before every page, like middleware in Express.

---

## 3. Redirect loop

### What happened

Some students were sent between `/login` and `/portal` until the browser gave up.

### Why

The proxy and the page checked the login in different ways. If a session was cancelled but its token had not expired, they disagreed:

```
/portal -> page asks Supabase: "cancelled"  -> go to /login
/login  -> proxy checks token: "still valid" -> go to /portal
...and so on
```

It was easy to miss, because with one browser and a fresh login both checks agree.

### Before

```ts
// src/proxy.ts
const { data } = await supabase.auth.getClaims();

// src/app/portal/layout.tsx
const { data: { user } } = await supabase.auth.getUser();
if (!user) redirect("/login");
```

### After

```ts
// src/lib/auth.ts
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims(); // the same check as the proxy
  ...
});

// src/app/portal/layout.tsx
const user = await getCurrentUser();
if (!user) redirect("/login");
```

### Why this works

Both places now use the same check, so they always give the same answer.

### Related fix: lost cookies

When a token expires, Supabase issues new ones and the proxy attaches them to its response. When redirecting, the proxy returned a different response without them, so the browser kept its old tokens.

```ts
// Before
return NextResponse.redirect(portalUrl);

// After
const response = NextResponse.redirect(url);
supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
return response;
```

---

## 4. Signing out

### What happened

Signing out on one device cancelled the student's session on every device. This was a common trigger for the redirect loop.

### Why

Supabase signs out everywhere unless told otherwise.

### Before and after

```ts
// Before: every device
await supabase.auth.signOut();

// After: the normal button signs out this device only
await supabase.auth.signOut({ scope: "local" });

// After: the new "Sign out of all devices" button on the account page
const { error } = await supabase.auth.signOut({ scope: "global" });
if (error) {
  setError("Could not sign out of all devices. Check your connection and try again.");
  return;
}
```

### Why this works

The student now chooses. The second button is for a lost or shared device: it cancels every session, so even a stolen refresh token stops working. It needs Supabase to answer, so the code checks for an error and never claims success when it failed.

Other devices can keep opening pages for up to an hour, until their access token expires. They cannot submit tests in that time.

---

## 5. Slow pages

Each call to Supabase goes over the internet and often takes 200 ms or more. Most of the delay came from making too many calls, one after another.

### Calls waiting for each other

```ts
// Before: about 600 ms
const user = await getUser();
const tests = await getTests();
const attempts = await getAttempts();

// After: about 200 ms
const user = await getCurrentUser(); // local, almost instant
const [tests, attempts] = await Promise.all([getTests(), getAttempts()]);
```

### The other causes

| Problem | Why it happened | Fix |
|---|---|---|
| The page waited for the student's name | The layout loaded the profile before showing anything | The name loads separately with `<Suspense>` |
| The same content was fetched for every student | Nothing was cached | Published content is cached for 60 seconds in `src/lib/content.ts`, and cleared when an admin edits it |
| The profile was loaded twice | The layout and page did not share data | `getProfile()` uses `cache()` |
| Menu clicks always showed a spinner | React keeps a spinner up for at least 300 ms | Menu links use `prefetch`, so pages load before the click |
| A 726 KB Hindi font loaded on every page | It was marked for early loading everywhere | It loads only when Hindi text is shown |
| The Excel library loaded with the admin page | It was imported at the top of the file | It is imported when a file is chosen |
| Every admin edit reloaded three lists | One function loaded everything | Only the changed list reloads |
| Student lists had no limit | Queries fetched every row | 100 at a time, with a "Load older" link |

### Results

Measured in a browser on a copy of the site, with a simulated 300 ms per Supabase call:

| Action | Before | After |
|---|---|---|
| Open a test | 670 ms | 55 ms |
| Submit a test | 1,260 ms | 660 ms |
| Result to Notes | 340 ms | 25 ms |
| Notes to Tests | 940 ms | 25 ms |

---

## 6. Security

The main lesson: **the Supabase address and public key are visible in the browser, so anyone can call the database directly without using the website.** Hiding something in the page does not protect it. Only database rules and server code do.

### 6.1 Students could read the correct answers

**Why:** the rule allowed students to read the questions of published tests. Supabase rules like this control which *rows* can be read, not which *columns*, so `correct_option` came with each question.

**Before:** any signed-in student could run this from the browser.

```ts
supabase.from("test_questions").select("correct_option");
```

**After:** `0006_protect_answers_and_scores.sql` removes student access to that table.

```sql
drop policy if exists "Authenticated users can view questions of published tests"
  on public.test_questions;
revoke all on public.test_questions from anon, authenticated;
```

**Why this works:** only the server can read questions now. It sends the test page everything except the answers, and returns those after the test is submitted.

### 6.2 Students could save fake scores

**Why:** the server calculated the score, but saved it using the student's own permission. The database therefore had to let students insert attempts, and it accepted any score.

```ts
// Before: saved as the student
await supabase.from("test_attempts").insert({ score, ... });

// After: saved by the server, using the secret key
await admin.from("test_attempts").insert({ user_id: user.id, score, ... });
```

```sql
revoke insert, update, delete, truncate on public.test_attempts from anon, authenticated;
```

**Why this works:** students no longer have permission to write scores. The server checks who they are, calculates the score and saves it.

### 6.3 Unlimited admin password guesses

**Why:** nothing counted failed logins, so a program could try passwords non-stop.

```ts
// After: src/app/api/admin/login/route.ts
const allowed =
  (await isWithinLimit(key, PER_VISITOR)) &&          // 5 per visitor in 15 minutes
  (await isWithinLimit("admin-login:all", EVERYONE)); // 100 in total in 15 minutes
if (!allowed) return /* 429: too many attempts */;
```

**Why this works:** the count is kept in the database, so it survives restarts and is shared by all servers. Attempts are counted before the password is checked. If the counter is unavailable, login is refused rather than left unprotected.

### 6.4 Admin sign out did not end the session

**Why:** the old cookie proved itself with a signature, and the server kept no record of it. Signing out only deleted the browser's copy, so a stolen copy worked for up to 12 hours.

```ts
// Before: any correctly signed, unexpired cookie was accepted
return constantTimeEqual(sig, expectedSig);

// After: the session must exist in the database
await createAdminClient()
  .from("admin_sessions")
  .select("token_hash")
  .eq("token_hash", sha256(token))
  .gt("expires_at", new Date().toISOString())
  .maybeSingle();
```

**Why this works:** signing out deletes the row, so every copy of the cookie stops working. Only a hash of the token is stored, so reading the table does not reveal a usable cookie. The proxy, admin page and admin API share this one check, which avoids another redirect loop.

The cost is one extra database call per admin request.

### 6.5 Anyone could sign up with someone else's email

**Why:** signup marked every email as confirmed without checking it.

```ts
// Before
await admin.auth.admin.createUser({ email, password, email_confirm: true });

// After, when REQUIRE_EMAIL_CONFIRMATION is true
await supabase.auth.signUp({ email, password, options: { emailRedirectTo: ... } });
```

**Why this works:** the account can be used only after someone opens the link sent to that address. **This is off until you complete the optional steps in section 1.** Signups are also limited to 20 per hour from one network, whether or not it is on.

### 6.6 Excel library with known vulnerabilities

**Why:** the version of `xlsx` on npm is old and no longer updated there. A harmful file could have misused it.

**After:** `package.json` uses version 0.20.3 from the SheetJS website, where fixed versions are published. `npm audit` now reports no vulnerabilities.

### 6.7 No security headers

**Why:** Next.js does not add them by default.

**After:** `next.config.ts` sends them with every page. They limit where scripts and data can come from, stop other sites from showing StudentSaathi inside a frame, and make browsers use HTTPS.

If you later add an outside service such as analytics or embedded video, add its address to the Content Security Policy in that file, or the browser will block it.

---

## 7. What is still limited

- **Cancelled sessions:** a signed-out or deleted student can open portal pages until their access token expires, up to an hour. This is the price of the fast local check.
- **Retakes:** answers are shown after a test is submitted, so a student can submit once, see them, and retake the test.
- **Older scores:** fake scores saved before migration 0006 are not removed.
- **Preloaded pages:** if a student keeps the site open, a menu page can be about 5 minutes old. Refreshing shows the latest.
- **Inline scripts:** the Content Security Policy still allows them, because Next.js needs them for pages built in advance.
- **Admin account:** there is one shared username and password. Use a long, unique password.

### How it was tested

The code was tested in a real browser on a copy of the project with a simulated Supabase. The migrations were run on a separate Postgres database, where both attacks (reading answers and saving a fake score) worked before the fix and were refused after it. The live site and database were not changed, so follow the checks in section 1 when deploying.

---

## 8. Checklist for new features

**Login and redirects**

- [ ] Use `getCurrentUser()` for students and `isAdminAuthenticated()` for admins. Do not add another check.
- [ ] For every redirect, ask: could the next page send the user straight back?
- [ ] Test with two browsers, signing out on one.

**Speed**

- [ ] At each `await`, ask: does this need the previous result? If not, use `Promise.all`.
- [ ] Limit every list, and cache content that is the same for everyone.
- [ ] Test with `npm run build` and `npm start`, by clicking around as well as refreshing.

**Security**

- [ ] For every new table, ask: what could a student do by calling Supabase directly?
- [ ] Keep private columns out of tables that students can read.
- [ ] Never trust a score, price or role sent by the browser.
- [ ] Limit any form that checks a password or creates something.
- [ ] Run `npm audit` before each release.
