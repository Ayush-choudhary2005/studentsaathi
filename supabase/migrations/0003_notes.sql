-- PDF study notes (stored as Google Drive links) categorized by exam and subject.
-- Admin uploads/edits notes later; authenticated students can browse published notes.

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  exam_category text not null,
  subject text not null,
  description text,
  drive_url text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_published_exam
  on public.notes (is_published, exam_category, created_at desc);

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function public.set_updated_at();

alter table public.notes enable row level security;

create policy "Authenticated users can view published notes"
  on public.notes
  for select
  to authenticated
  using (is_published = true);

-- Sample published notes so the portal Notes page works immediately.
insert into public.notes (
  id,
  title,
  exam_category,
  subject,
  description,
  drive_url,
  is_published
)
values
  (
    '22222222-2222-4222-8222-222222222201',
    'Percentage, Profit & Loss Formula Sheet (Bilingual)',
    'SSC',
    'Quantitative Aptitude',
    'Short tricks and standard formulas for SSC CGL, CHSL, and MTS.',
    'https://drive.google.com/',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Banking & Financial Awareness Digest',
    'Banking',
    'Banking Awareness',
    'RBI policy terms, NPAs, and recent banking updates for IBPS & SBI.',
    'https://drive.google.com/',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'General Science Physics & Chemistry One-Liners',
    'Railway',
    'General Science',
    'High-yield NCERT summary notes for RRB NTPC, Group D, and ALP.',
    'https://drive.google.com/',
    true
  )
on conflict (id) do nothing;
