# StudentSaathi: system design

## Decisions

| Topic | Decision |
|---|---|
| Database | **Supabase (Postgres)**. The data is relational (student → attempt → test → questions), and Supabase also supplies login and PDF storage. MongoDB would need separate services for both. |
| App | One Next.js project on Vercel. No separate backend. |
| Login | Username and password only. No email, OTP or Google. |
| Exams | SSC, Banking, Railway (fixed list, `exam_category`). |
| Tests | MCQ with 4 options, one correct. Timer, marks and negative marks set per test. |
| Adding questions | Form, or CSV upload. |
| Language | Tests, notes, exam info and notifications in English and Hindi with a toggle. Menus and buttons in English. |
| Notes | PDF upload, one file per language, at least one required. |

Defaults chosen without asking; each is easy to change:
- Retakes are unlimited and every attempt is kept.
- Answers and explanations are shown after submitting.
- Exam info and notifications are public; notes and tests need login.
- Notifications appear inside the website only (bell with unread count).
- No anti-cheating features.

## How username login works
Supabase Auth requires an email, so the app builds an internal one the user never sees:
`<username>@users.studentsaathi.invalid`. No email is ever sent. Keep this in one helper, `usernameToEmail()`.

- **Sign up:** server action validates the username (`^[a-z0-9_]{3,20}$`, lowercased) and password (8+
  characters), then calls `auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })`.
  A database trigger creates the profile. The browser then signs in.
- **Sign in:** call `signInWithPassword` from the **browser** client. From the server, every student would
  share Vercel's IP address and hit Supabase's rate limit together.
- **Forgotten password:** there is no email to send a link to, so the admin sets a new password from the
  Students page. Say this on the login page.
- Public sign-ups are turned off in Supabase, so accounts can only come from our server action.

## Pages

| Route | Who | Content |
|---|---|---|
| `/` | Everyone | About the site, the three exams, latest notifications and upcoming exams, Login / Create account |
| `/login`, `/signup` | Signed out | Forms |
| `/dashboard` | Student | Open test to resume, upcoming exams, recent notifications, latest results |
| `/notes` | Student | Filter by exam and subject; open PDF by signed URL |
| `/tests` | Student | Published tests by exam: questions, minutes, marks, negative marks, Start / Resume / Retake |
| `/test/[attemptId]` | Student | Test window, full screen without the site menu |
| `/results`, `/results/[attemptId]` | Student | All attempts; score and question-by-question review |
| `/exams`, `/notifications` | Everyone | Exam details and dates; updates. Signed-in visits mark notifications as seen |
| `/admin` | Admin | Counts and shortcuts |
| `/admin/notes`, `/admin/exams`, `/admin/notifications` | Admin | List, create, edit, delete, publish |
| `/admin/tests`, `/admin/tests/[id]` | Admin | Test settings, question form, CSV import, publish |
| `/admin/records` | Admin | All attempts; filter by exam, test, student; export CSV |
| `/admin/students` | Admin | List, search, reset password |

## Database
Full SQL: `supabase/migrations/0001_init.sql`.

| Table | Holds |
|---|---|
| `profiles` | username, name, role, language preference |
| `exams` | Exam info: dates, details, official link |
| `notifications` | Updates, optionally tied to a category or exam |
| `notes` | Note titles and PDF paths |
| `tests` | Settings; `question_count` is automatic |
| `questions` | Bilingual question and options, optional image |
| `answer_keys` | Correct option and explanation, hidden until the student submits |
| `attempts` | The test record: answers, times, score |

Storage buckets: `notes` (private, PDF, 20 MB) and `question-images` (public, 2 MB).

| Function | Called when |
|---|---|
| `start_attempt(p_test_id)` | Start or Resume. Returns the attempt |
| `save_answers(p_attempt_id, p_answers)` | Autosave. Returns `false` if the attempt is closed |
| `submit_attempt(p_attempt_id, p_answers)` | Submit or time over. Returns the scored attempt |
| `finalize_expired_attempts()` | Before showing dashboard, tests, results or admin records |
| `save_questions(p_test_id, p_questions)` | Question form (array of one) and CSV import. All or nothing |

Errors start with a code to map to friendly text: `TEST_LOCKED`, `TEST_INCOMPLETE`, `TEST_NOT_AVAILABLE`,
`INVALID_ANSWERS`, `ATTEMPT_NOT_FOUND`, `QUESTION_NOT_FOUND`, `ADMIN_ONLY`, `NOT_SIGNED_IN`.

Rules the database enforces:
- Publishing needs at least one question, each with an answer.
- Questions can be added or removed only in an unpublished test with no attempts. Editing text or
  correcting an answer always works, and existing results are re-scored.
- Time and marks are fixed after the first attempt. An attempted test can be unpublished, not deleted.

## Test window
- Header: test title, language toggle, countdown, Submit.
- Body: section, question number, question, image, four large options.
- Buttons: Previous, Clear, Mark for review, Save & Next.
- Question palette: grey not visited, red not answered, green answered, purple marked. Show a number and
  accessible label too, not colour alone. On mobile it opens as a drawer.
- Answers are one object, `{ "<question id>": "A" }`. Autosave the whole object about 1 second after a
  change, and keep a copy in `localStorage` so a dropped connection loses nothing.
- Countdown uses `expires_at` minus the server's current time, sent with the page. Do not trust the phone's clock.
- Submit asks for confirmation with answered / unanswered counts. At zero, submit automatically.
  The server accepts answers up to 30 seconds late to allow for slow networks.
- Reload or another device resumes from saved answers.
- "Mark for review" is kept only in the browser and does not affect the score.

## CSV import
Template: `docs/questions-template.csv`. Save from Excel as **CSV UTF-8**, otherwise Hindi is corrupted.

- Required: `question_en`, `option_a_en` to `option_d_en`, `correct_option` (A to D, any case).
- Optional: `section`, all `_hi` columns, `explanation_en`, `explanation_hi`. A blank `_hi` cell copies the
  English text and shows a warning.
- Parse in the browser, show a preview with row-numbered errors, and enable Import only at zero errors.
- Limit 200 rows per file. Images are added afterwards through the form.

## Uploads and downloads
- Files go straight from the admin's browser to Supabase Storage, because Vercel limits request size.
- Name objects `<uuid>.pdf`. Upload the file first, then save the row; if saving fails, delete the file.
  Delete the file when its note is deleted or replaced.
- Students open notes through a signed URL valid for 10 minutes.

## Free-tier limits to know
- Supabase free: 500 MB database, 1 GB files, 5 GB downloads a month. With 5 MB PDFs that is about 200
  files and 1,000 downloads a month, so compress PDFs. Downloads will run out first.
- Supabase pauses free projects after a week without activity. A daily Vercel cron job makes a small
  database query to help prevent this; it is not guaranteed.
- Free projects should not be relied on for backups. Export the database regularly.
- Vercel's free Hobby plan is for personal, non-commercial use. If the site charges fees or shows ads, use Pro.

## Not in version 1
Payments, email or SMS, leaderboards, formula typesetting, sectional timers, multiple-correct questions,
offline mode, Hindi menus.
