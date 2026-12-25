-- Notifications, upcoming exams, results, and admit cards for StudentSaathi.
-- Admin creates/edits entries later; authenticated students view published updates.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  board text not null,
  category text not null check (category in ('Notification', 'Upcoming Exam', 'Result', 'Admit Card')),
  title text not null,
  detail text not null,
  event_date text not null,
  status text not null,
  link_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_published_category
  on public.notifications (is_published, category, created_at desc);

drop trigger if exists notifications_set_updated_at on public.notifications;
create trigger notifications_set_updated_at
  before update on public.notifications
  for each row
  execute function public.set_updated_at();

alter table public.notifications enable row level security;

create policy "Authenticated users can view published notifications"
  on public.notifications
  for select
  to authenticated
  using (is_published = true);

-- Sample published updates so the default portal page works immediately.
insert into public.notifications (
  id,
  board,
  category,
  title,
  detail,
  event_date,
  status,
  is_published
)
values
  (
    '33333333-3333-4333-8333-333333333301',
    'SSC',
    'Notification',
    'SSC CGL 2026 Official Notification & Exam Calendar',
    'Online application window and Tier-I tentative schedule published.',
    'Last date: 24 Jan 2027',
    'Open',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'Banking',
    'Upcoming Exam',
    'IBPS PO Prelims 2026–27',
    '100 questions across English, Quantitative Aptitude, and Reasoning (60 mins).',
    'Exam: 18 Jan 2027',
    'Upcoming',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'Railway',
    'Result',
    'RRB NTPC CBT-1 Scorecards & Shortlist',
    'Zone-wise cut-off marks and roll numbers released for CBT-2.',
    'Declared: 20 Dec 2026',
    'Declared',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'Banking',
    'Admit Card',
    'SBI Clerk Preliminary Call Letter',
    'Download shift timing and exam centre details using registration number.',
    'Available now',
    'Live',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'SSC',
    'Upcoming Exam',
    'SSC CHSL Tier-II Examination',
    'Computer-based objective paper followed by typing/skill test.',
    'Exam: 02 Feb 2027',
    'Upcoming',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'Railway',
    'Notification',
    'RRB ALP & Technician Revised Vacancy Table',
    'Updated zone-wise vacancy breakdown across participating RRBs.',
    'Updated: 15 Dec 2026',
    'Notice',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    'Banking',
    'Result',
    'IBPS RRB Officer Scale-I Final Merit List',
    'Provisional allotment list and combined scorecards published.',
    'Declared: 10 Dec 2026',
    'Declared',
    true
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    'SSC',
    'Upcoming Exam',
    'SSC GD Constable CBT 2027',
    '80 questions in 60 minutes; available in Hindi, English, and regional languages.',
    'Exam: 14 Feb 2027',
    'Upcoming',
    true
  )
on conflict (id) do nothing;
