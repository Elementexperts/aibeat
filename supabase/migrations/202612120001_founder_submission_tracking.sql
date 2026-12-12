-- Opt-in pilot only. The existing form, review workflow and policies are unchanged.
create table if not exists public.founder_submission_tracking (
  submission_id uuid primary key references public.public_form_submissions(id) on delete cascade,
  token_hash text unique not null check (token_hash ~ '^[0-9a-f]{64}$'),
  stage text not null check (stage in ('received', 'in_review', 'needs_changes', 'live', 'closed')),
  product_name text not null check (char_length(product_name) between 1 and 120),
  founder_note text check (char_length(founder_note) <= 280),
  listing_slug text check (listing_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(listing_slug) <= 120),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  check ((stage = 'live') = (listing_slug is not null)),
  check (stage <> 'needs_changes' or nullif(btrim(founder_note), '') is not null)
);

alter table public.founder_submission_tracking enable row level security;
revoke all on table public.founder_submission_tracking from public, anon, authenticated;
grant select, insert, update, delete on public.founder_submission_tracking to service_role;
