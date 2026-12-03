#!/usr/bin/env bash
# Past nog niet uitgevoerde SQL-migraties toe (volgorde = bestandsnaam).
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source .env.local; set +a

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c \
  "create table if not exists public._migrations (name text primary key, applied_at timestamptz default now());
   alter table public._migrations enable row level security;
   revoke all on public._migrations from anon, authenticated;"

for f in supabase/migrations/*.sql; do
  name=$(basename "$f")
  done=$(psql "$DATABASE_URL" -tAc "select 1 from public._migrations where name = '$name'")
  if [[ "$done" == "1" ]]; then echo "skip  $name"; continue; fi
  echo "apply $name"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q --single-transaction \
    -f "$f" -c "insert into public._migrations(name) values ('$name')"
done
