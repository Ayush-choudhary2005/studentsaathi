-- StudentSaathi: initial schema.
-- Run once in Supabase (SQL Editor, or `supabase db push`). Later changes go in new files.

create type public.exam_category as enum ('ssc', 'banking', 'railway');
create type public.user_role as enum ('student', 'admin');
create type public.attempt_status as enum ('in_progress', 'submitted');

-- ---------- Tables ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  full_name text not null default '' check (length(full_name) <= 80),
  role public.user_role not null default 'student',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  notifications_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- "Exam info": one row per real-world recruitment exam, e.g. SSC CGL 2027.
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  category public.exam_category not null,
  title_en text not null,
  title_hi text not null,
  details_en text not null default '',
  details_hi text not null default '',
  application_start date,
  application_end date,
  exam_date date,
  official_url text check (official_url is null or official_url ~ '^https?://'),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- category null = shown to everyone, whichever exam they follow.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  category public.exam_category,
  exam_id uuid references public.exams (id) on delete set null,
  title_en text not null,
  title_hi text not null,
  body_en text not null default '',
  body_hi text not null default '',
  created_at timestamptz not null default now()
);

-- Paths are object names inside the private "notes" storage bucket.
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  category public.exam_category not null,
  subject text not null,
  title_en text not null,
  title_hi text not null,
  file_path_en text,
  file_path_hi text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  check (file_path_en is not null or file_path_hi is not null)
);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  category public.exam_category not null,
  title_en text not null,
  title_hi text not null,
  duration_minutes int not null check (duration_minutes between 1 and 300),
  marks_per_question numeric(8, 4) not null default 1 check (marks_per_question > 0),
  negative_marks numeric(8, 4) not null default 0 check (negative_marks >= 0),
  question_count int not null default 0,   -- maintained by trigger
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests (id) on delete cascade,
  position int not null,
  section text not null default 'General',
  question_en text not null,
  question_hi text not null,
  option_a_en text not null, option_a_hi text not null,
  option_b_en text not null, option_b_hi text not null,
  option_c_en text not null, option_c_hi text not null,
  option_d_en text not null, option_d_hi text not null,
  image_path text   -- optional object in the public "question-images" bucket
);

-- Kept apart from questions so the browser never receives answers mid-test.
create table public.answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  explanation_en text not null default '',
  explanation_hi text not null default ''
);

-- The test record. answers looks like {"<question id>": "A", ...}.
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  test_id uuid not null references public.tests (id) on delete restrict,
  status public.attempt_status not null default 'in_progress',
  answers jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  correct_count int,
  wrong_count int,
  skipped_count int,
  score numeric(10, 2),
  max_score numeric(10, 2)
);

create index on public.exams (category, exam_date);
create index on public.notifications (created_at desc);
create index on public.notes (category, subject);
create index on public.tests (category);
create index on public.questions (test_id, position);
create index on public.attempts (user_id, started_at desc);
create index on public.attempts (test_id);
create unique index one_open_attempt_per_test
  on public.attempts (user_id, test_id) where status = 'in_progress';

-- ---------- Helpers and triggers ----------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Account creation: username is the part of the internal email before the @.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, full_name)
  values (new.id, split_part(new.email, '@', 1),
          coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Questions can be added or removed only while a test is a draft nobody has taken.
create function public.guard_question_changes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_test uuid := case when tg_op = 'DELETE' then old.test_id else new.test_id end;
begin
  if exists (select 1 from public.tests where id = v_test and is_published)
     or exists (select 1 from public.attempts where test_id = v_test) then
    raise exception 'TEST_LOCKED: questions cannot be added or removed once a test is published or attempted';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger guard_question_changes before insert or delete on public.questions
  for each row execute function public.guard_question_changes();

create function public.sync_question_count() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_test uuid := case when tg_op = 'DELETE' then old.test_id else new.test_id end;
begin
  update public.tests set question_count =
    (select count(*) from public.questions where test_id = v_test) where id = v_test;
  return null;
end $$;

create trigger sync_question_count after insert or delete on public.questions
  for each row execute function public.sync_question_count();

create function public.guard_test_changes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_published and (
       not exists (select 1 from public.questions where test_id = new.id)
       or exists (select 1 from public.questions q
                  left join public.answer_keys k on k.question_id = q.id
                  where q.test_id = new.id and k.question_id is null)) then
    raise exception 'TEST_INCOMPLETE: a test needs at least one question, each with an answer, to be published';
  end if;
  if tg_op = 'UPDATE'
     and (new.duration_minutes, new.marks_per_question, new.negative_marks)
         is distinct from (old.duration_minutes, old.marks_per_question, old.negative_marks)
     and exists (select 1 from public.attempts where test_id = new.id) then
    raise exception 'TEST_LOCKED: time and marks cannot change once a test is attempted';
  end if;
  return new;
end $$;

create trigger guard_test_changes before insert or update on public.tests
  for each row execute function public.guard_test_changes();

-- ---------- Test engine ----------

-- Internal: computes the result from saved answers.
create function public.score_attempt(p_attempt_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.attempts a set
    correct_count = r.correct,
    wrong_count = r.wrong,
    skipped_count = r.total - r.correct - r.wrong,
    score = round(r.correct * t.marks_per_question - r.wrong * t.negative_marks, 2),
    max_score = round(r.total * t.marks_per_question, 2)
  from public.tests t, (
    select count(*) as total,
      count(*) filter (where x.answers ->> q.id::text = k.correct_option) as correct,
      count(*) filter (where x.answers ->> q.id::text in ('A', 'B', 'C', 'D')
                         and x.answers ->> q.id::text <> k.correct_option) as wrong
    from public.attempts x
    join public.questions q on q.test_id = x.test_id
    join public.answer_keys k on k.question_id = q.id
    where x.id = p_attempt_id
  ) r
  where a.id = p_attempt_id and t.id = a.test_id;
$$;

-- Closes attempts whose time ran out with the tab closed. Students: own. Admin: all.
create function public.finalize_expired_attempts() returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  for v_id in
    update public.attempts set status = 'submitted', submitted_at = expires_at
    where status = 'in_progress' and expires_at + interval '30 seconds' < now()
      and (user_id = (select auth.uid()) or public.is_admin())
    returning id
  loop
    perform public.score_attempt(v_id);
  end loop;
end $$;

-- Starts a test, or resumes the open attempt.
create function public.start_attempt(p_test_id uuid) returns public.attempts
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_attempt public.attempts;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  perform public.finalize_expired_attempts();

  insert into public.attempts (user_id, test_id, expires_at)
  select v_uid, t.id, now() + make_interval(mins => t.duration_minutes)
  from public.tests t where t.id = p_test_id and t.is_published
  on conflict (user_id, test_id) where status = 'in_progress' do nothing;

  select * into v_attempt from public.attempts
  where user_id = v_uid and test_id = p_test_id and status = 'in_progress';
  if not found then raise exception 'TEST_NOT_AVAILABLE'; end if;
  return v_attempt;
end $$;

-- Autosave: send the whole answers map. Returns false once the attempt is closed.
create function public.save_answers(p_attempt_id uuid, p_answers jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 50000 then
    raise exception 'INVALID_ANSWERS';
  end if;
  update public.attempts set answers = p_answers
  where id = p_attempt_id and user_id = auth.uid() and status = 'in_progress'
    and now() <= expires_at + interval '30 seconds';
  return found;
end $$;

-- Safe to call twice: a second call returns the existing result.
create function public.submit_attempt(p_attempt_id uuid, p_answers jsonb) returns public.attempts
language plpgsql security definer set search_path = '' as $$
declare v_attempt public.attempts;
begin
  perform public.save_answers(p_attempt_id, p_answers);
  update public.attempts set status = 'submitted', submitted_at = least(now(), expires_at)
  where id = p_attempt_id and user_id = auth.uid() and status = 'in_progress';
  if found then perform public.score_attempt(p_attempt_id); end if;

  select * into v_attempt from public.attempts
  where id = p_attempt_id and user_id = auth.uid();
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return v_attempt;
end $$;

-- Used by both the question form and CSV import; all rows save or none do.
-- An item with "id" edits that question; without it, a question is appended.
-- Existing results are re-scored, so correcting a wrong answer key is safe.
create function public.save_questions(p_test_id uuid, p_questions jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare v_item jsonb; v_id uuid; v_next int; v_count int := 0; v_attempt uuid;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  select coalesce(max(position), 0) into v_next from public.questions where test_id = p_test_id;

  for v_item in select value from jsonb_array_elements(p_questions) loop
    if v_item ->> 'id' is null then
      v_next := v_next + 1;
      insert into public.questions (test_id, position, section, question_en, question_hi,
        option_a_en, option_a_hi, option_b_en, option_b_hi,
        option_c_en, option_c_hi, option_d_en, option_d_hi, image_path)
      values (p_test_id, v_next, coalesce(v_item ->> 'section', 'General'),
        v_item ->> 'question_en', v_item ->> 'question_hi',
        v_item ->> 'option_a_en', v_item ->> 'option_a_hi',
        v_item ->> 'option_b_en', v_item ->> 'option_b_hi',
        v_item ->> 'option_c_en', v_item ->> 'option_c_hi',
        v_item ->> 'option_d_en', v_item ->> 'option_d_hi', v_item ->> 'image_path')
      returning id into v_id;
    else
      update public.questions set
        section = coalesce(v_item ->> 'section', 'General'),
        question_en = v_item ->> 'question_en', question_hi = v_item ->> 'question_hi',
        option_a_en = v_item ->> 'option_a_en', option_a_hi = v_item ->> 'option_a_hi',
        option_b_en = v_item ->> 'option_b_en', option_b_hi = v_item ->> 'option_b_hi',
        option_c_en = v_item ->> 'option_c_en', option_c_hi = v_item ->> 'option_c_hi',
        option_d_en = v_item ->> 'option_d_en', option_d_hi = v_item ->> 'option_d_hi',
        image_path = v_item ->> 'image_path'
      where id = (v_item ->> 'id')::uuid and test_id = p_test_id
      returning id into v_id;
      if v_id is null then raise exception 'QUESTION_NOT_FOUND'; end if;
    end if;

    insert into public.answer_keys (question_id, correct_option, explanation_en, explanation_hi)
    values (v_id, v_item ->> 'correct_option',
      coalesce(v_item ->> 'explanation_en', ''), coalesce(v_item ->> 'explanation_hi', ''))
    on conflict (question_id) do update set correct_option = excluded.correct_option,
      explanation_en = excluded.explanation_en, explanation_hi = excluded.explanation_hi;
    v_count := v_count + 1;
  end loop;

  for v_attempt in select id from public.attempts
    where test_id = p_test_id and status = 'submitted' loop
    perform public.score_attempt(v_attempt);
  end loop;
  return v_count;
end $$;

-- ---------- Permissions ----------

alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.notifications enable row level security;
alter table public.notes enable row level security;
alter table public.tests enable row level security;
alter table public.questions enable row level security;
alter table public.answer_keys enable row level security;
alter table public.attempts enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant select on public.exams, public.notifications to anon;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.exams, public.notifications, public.notes, public.tests to authenticated;
grant delete on public.questions to authenticated;            -- add/edit goes through save_questions
grant update (full_name, preferred_language, notifications_seen_at) on public.profiles to authenticated;
-- No write access to attempts, answer_keys or profiles.role: functions and SQL Editor only.

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.finalize_expired_attempts(), public.start_attempt(uuid),
  public.save_answers(uuid, jsonb), public.submit_attempt(uuid, jsonb),
  public.save_questions(uuid, jsonb) to authenticated;

create policy "own profile or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read exams" on public.exams for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "admin writes exams" on public.exams for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read notifications" on public.notifications for select to anon, authenticated using (true);
create policy "admin writes notifications" on public.notifications for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read notes" on public.notes for select to authenticated
  using (is_published or (select public.is_admin()));
create policy "admin writes notes" on public.notes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read attempts" on public.attempts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Own attempts keep a test readable in history after it is unpublished.
create policy "read tests" on public.tests for select to authenticated
  using (is_published or (select public.is_admin()) or exists (
    select 1 from public.attempts a where a.test_id = tests.id and a.user_id = (select auth.uid())));
create policy "admin writes tests" on public.tests for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Questions appear after starting; answers appear after submitting.
create policy "read questions" on public.questions for select to authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.attempts a where a.test_id = questions.test_id and a.user_id = (select auth.uid())));
create policy "admin deletes questions" on public.questions for delete to authenticated
  using ((select public.is_admin()));
create policy "read answers" on public.answer_keys for select to authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.questions q join public.attempts a on a.test_id = q.test_id
    where q.id = answer_keys.question_id and a.user_id = (select auth.uid()) and a.status = 'submitted'));

-- ---------- Storage ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('notes', 'notes', false, 20971520, array['application/pdf']),
  ('question-images', 'question-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy "admin manages portal files" on storage.objects for all to authenticated
  using (bucket_id in ('notes', 'question-images') and (select public.is_admin()))
  with check (bucket_id in ('notes', 'question-images') and (select public.is_admin()));
create policy "students read published notes" on storage.objects for select to authenticated
  using (bucket_id = 'notes' and exists (
    select 1 from public.notes n
    where n.is_published and objects.name in (n.file_path_en, n.file_path_hi)));
