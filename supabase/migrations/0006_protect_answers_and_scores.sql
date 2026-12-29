-- Run this AFTER the matching code is live: older code reads questions and saves
-- attempts as the student, which this migration blocks.

-- Questions include correct_option and explanation, and students can call the Supabase
-- API directly. Only the server may read them now; it sends pages everything but the answers.
drop policy if exists "Authenticated users can view questions of published tests"
  on public.test_questions;
revoke all on public.test_questions from anon, authenticated;

-- Students could insert an attempt with any score. Only the server may save attempts now.
-- Students can still read their own.
drop policy if exists "Users can insert own test attempts" on public.test_attempts;
revoke insert, update, delete, truncate on public.test_attempts from anon, authenticated;

grant select, insert, update, delete on public.test_questions, public.test_attempts to service_role;
