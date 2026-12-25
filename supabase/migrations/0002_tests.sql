-- Tests, MCQ questions, and student attempt records for StudentSaathi.
-- Admin uploads/edits tests and questions; authenticated students can view published tests and submit attempts.

create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  exam_category text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  marks_per_question numeric(6, 2) not null default 1 check (marks_per_question > 0),
  negative_marking numeric(6, 2) not null default 0.25 check (negative_marking >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.test_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests (id) on delete cascade,
  question_order integer not null,
  question_text text not null,
  question_text_hi text,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  explanation text,
  created_at timestamptz not null default now(),
  unique (test_id, question_order)
);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  total_questions integer not null check (total_questions >= 0),
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  unattempted_count integer not null default 0,
  score numeric(8, 2) not null default 0,
  max_score numeric(8, 2) not null default 0,
  time_taken_seconds integer not null default 0,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_test_questions_test_id_order
  on public.test_questions (test_id, question_order);

create index if not exists idx_test_attempts_user_test
  on public.test_attempts (user_id, test_id, submitted_at desc);

-- Keep `updated_at` current on `public.tests`.
drop trigger if exists tests_set_updated_at on public.tests;
create trigger tests_set_updated_at
  before update on public.tests
  for each row
  execute function public.set_updated_at();

-- Row Level Security
alter table public.tests enable row level security;
alter table public.test_questions enable row level security;
alter table public.test_attempts enable row level security;

create policy "Authenticated users can view published tests"
  on public.tests
  for select
  to authenticated
  using (is_published = true);

create policy "Authenticated users can view questions of published tests"
  on public.test_questions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.tests t
      where t.id = test_id and t.is_published = true
    )
  );

create policy "Users can view own test attempts"
  on public.test_attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own test attempts"
  on public.test_attempts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Sample published test so the portal test section works immediately.
insert into public.tests (
  id,
  title,
  exam_category,
  description,
  duration_minutes,
  marks_per_question,
  negative_marking,
  is_published
)
values (
  '11111111-1111-4111-8111-111111111111',
  'SSC CGL Quantitative & Reasoning Mini Mock',
  'SSC',
  '5-question timed practice set with standard 0.50 negative marking.',
  10,
  2.00,
  0.50,
  true
)
on conflict (id) do nothing;

insert into public.test_questions (
  test_id,
  question_order,
  question_text,
  question_text_hi,
  option_a,
  option_b,
  option_c,
  option_d,
  correct_option,
  explanation
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    1,
    'A train 150 m long is running at 54 km/h. How long will it take to pass a pole?',
    '150 मीटर लंबी रेलगाड़ी 54 किमी/घंटा की चाल से चल रही है। वह एक खंभे को कितने समय में पार करेगी?',
    '8 seconds',
    '10 seconds',
    '12 seconds',
    '15 seconds',
    'B',
    '54 km/h = 54 × (5/18) = 15 m/s. Time = 150 / 15 = 10 seconds.'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    2,
    'If the cost price of 12 pens is equal to the selling price of 10 pens, what is the profit percentage?',
    'यदि 12 पेन का क्रय मूल्य 10 पेन के विक्रय मूल्य के बराबर है, तो लाभ प्रतिशत क्या है?',
    '15%',
    '16.67%',
    '20%',
    '25%',
    'C',
    'Profit = (12 - 10) / 10 × 100 = 20%.'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    3,
    'Find the missing number in the series: 3, 7, 15, 31, 63, ?',
    'श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 3, 7, 15, 31, 63, ?',
    '95',
    '125',
    '127',
    '131',
    'C',
    'Each term follows (previous × 2) + 1: 63 × 2 + 1 = 127.'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    4,
    'A can complete a piece of work in 12 days and B in 18 days. Working together, in how many days will they finish it?',
    'A किसी कार्य को 12 दिनों में और B 18 दिनों में पूरा कर सकता है। एक साथ कार्य करते हुए वे इसे कितने दिनों में पूरा करेंगे?',
    '6.5 days',
    '7.2 days',
    '8 days',
    '9 days',
    'B',
    'Combined rate = 1/12 + 1/18 = 5/36. Time = 36/5 = 7.2 days.'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    5,
    'What is the simple interest on ₹4,000 at 7.5% per annum for 2 years?',
    '₹4,000 पर 7.5% वार्षिक दर से 2 वर्ष का साधारण ब्याज कितना होगा?',
    '₹500',
    '₹550',
    '₹600',
    '₹650',
    'C',
    'SI = (4000 × 7.5 × 2) / 100 = ₹600.'
  )
on conflict (test_id, question_order) do nothing;
