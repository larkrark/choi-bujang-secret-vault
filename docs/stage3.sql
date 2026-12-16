create table if not exists public.personal_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 100),
  content text not null check (length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.personal_notes enable row level security;
revoke all on public.personal_notes from public, anon, authenticated;
grant select, insert, update, delete on public.personal_notes to service_role;
