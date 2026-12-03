-- Clubplatform: kernschema voor multi-tenant inbox.
-- Elke tabel met clubdata heeft club_id; Row Level Security zorgt dat een
-- ingelogde gebruiker alleen rijen ziet van clubs waar hij lid van is.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- clubs
create table public.clubs (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  sport       text not null,
  created_at  timestamptz not null default now()
);

create table public.memberships (
  user_id     uuid not null references auth.users(id) on delete cascade,
  club_id     uuid not null references public.clubs(id) on delete cascade,
  role        text not null default 'vrijwilliger'
              check (role in ('beheerder', 'vrijwilliger')),
  display_name text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, club_id)
);

-- Helper voor policies. security definer + vaste search_path zodat de check
-- zelf niet door RLS op memberships wordt geblokkeerd.
create or replace function public.is_club_member(target_club uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.club_id = target_club and m.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_club_member(uuid) from public, anon;
grant execute on function public.is_club_member(uuid) to authenticated;

-- ---------------------------------------------------------------- mail
create table public.mailboxes (
  id            uuid primary key default gen_random_uuid(),
  club_id       uuid not null references public.clubs(id) on delete cascade,
  provider      text not null default 'gmail_imap',
  imap_folder   text not null,          -- Gmail-label per club
  address       text not null,          -- weergave / reply-adres
  last_uid      bigint not null default 0,
  uid_validity  bigint,
  last_synced_at timestamptz,
  unique (club_id, imap_folder)
);

create table public.emails (
  id            uuid primary key default gen_random_uuid(),
  club_id       uuid not null references public.clubs(id) on delete cascade,
  mailbox_id    uuid not null references public.mailboxes(id) on delete cascade,
  message_id    text not null,
  imap_uid      bigint,
  from_name     text,
  from_email    text not null,
  to_email      text,
  subject       text not null default '',
  body_text     text not null default '',  -- BSN's zijn hier al uit verwijderd
  redactions    text[] not null default '{}',
  received_at   timestamptz not null,
  status        text not null default 'nieuw'
                check (status in ('nieuw', 'in_behandeling', 'afgehandeld', 'genegeerd')),
  created_at    timestamptz not null default now(),
  unique (mailbox_id, message_id)
);
create index emails_club_received_idx on public.emails (club_id, received_at desc);

create table public.email_analyses (
  id              uuid primary key default gen_random_uuid(),
  email_id        uuid not null unique references public.emails(id) on delete cascade,
  club_id         uuid not null references public.clubs(id) on delete cascade,
  status          text not null default 'klaar' check (status in ('klaar', 'mislukt')),
  categories      text[] not null default '{}',
  urgency         text check (urgency in ('laag', 'normaal', 'hoog', 'kritiek')),
  urgency_reason  text,
  summary         text,
  extracted       jsonb not null default '{}'::jsonb,
  flags           text[] not null default '{}',
  route_to        text,
  reply_language  text,
  suggested_reply text,
  error           text,
  model           text,
  input_tokens    integer,
  output_tokens   integer,
  cost_usd        numeric(10, 6),
  created_at      timestamptz not null default now()
);

create table public.reply_drafts (
  id            uuid primary key default gen_random_uuid(),
  email_id      uuid not null unique references public.emails(id) on delete cascade,
  club_id       uuid not null references public.clubs(id) on delete cascade,
  body          text not null,
  status        text not null default 'concept'
                check (status in ('concept', 'verzonden', 'mislukt')),
  updated_by    uuid references auth.users(id),
  approved_by   uuid references auth.users(id),
  approved_at   timestamptz,
  sent_at       timestamptz,
  sent_to       text,            -- daadwerkelijke ontvanger (test-redirect zichtbaar)
  smtp_message_id text,
  error         text,
  updated_at    timestamptz not null default now()
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  club_id     uuid not null references public.clubs(id) on delete cascade,
  user_id     uuid references auth.users(id),
  action      text not null,
  entity      text not null,
  entity_id   uuid,
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_club_idx on public.audit_log (club_id, created_at desc);

-- ---------------------------------------------------------------- RLS
alter table public.clubs          enable row level security;
alter table public.memberships    enable row level security;
alter table public.mailboxes      enable row level security;
alter table public.emails         enable row level security;
alter table public.email_analyses enable row level security;
alter table public.reply_drafts   enable row level security;
alter table public.audit_log      enable row level security;

-- Geen toegang voor anonieme bezoekers; ingelogde gebruikers alleen expliciet.
revoke all on all tables in schema public from anon, authenticated;

grant select                 on public.clubs, public.memberships, public.mailboxes to authenticated;
grant select, update         on public.emails to authenticated;
grant select                 on public.email_analyses to authenticated;
grant select, insert, update on public.reply_drafts to authenticated;
grant select, insert         on public.audit_log to authenticated;

create policy clubs_member_read on public.clubs
  for select to authenticated using (public.is_club_member(id));

create policy memberships_own_club_read on public.memberships
  for select to authenticated using (public.is_club_member(club_id));

create policy mailboxes_member_read on public.mailboxes
  for select to authenticated using (public.is_club_member(club_id));

create policy emails_member_read on public.emails
  for select to authenticated using (public.is_club_member(club_id));
create policy emails_member_update on public.emails
  for update to authenticated
  using (public.is_club_member(club_id))
  with check (public.is_club_member(club_id));

create policy analyses_member_read on public.email_analyses
  for select to authenticated using (public.is_club_member(club_id));

create policy drafts_member_read on public.reply_drafts
  for select to authenticated using (public.is_club_member(club_id));
create policy drafts_member_insert on public.reply_drafts
  for insert to authenticated with check (public.is_club_member(club_id));
create policy drafts_member_update on public.reply_drafts
  for update to authenticated
  using (public.is_club_member(club_id))
  with check (public.is_club_member(club_id));

create policy audit_member_read on public.audit_log
  for select to authenticated using (public.is_club_member(club_id));
create policy audit_member_insert on public.audit_log
  for insert to authenticated
  with check (public.is_club_member(club_id) and user_id = (select auth.uid()));

-- Kolommen die een gebruiker op emails mag wijzigen: alleen status.
revoke update on public.emails from authenticated;
grant update (status) on public.emails to authenticated;
