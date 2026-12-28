create table topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  area text not null check (area in ('dsa','system_design','gate','college')),
  section text not null,
  title text not null,
  url text check (url ~ '^https?://'),
  position int not null default 0, -- keeps the order of the imported sheet
  key_idea text,
  counts_for_gate boolean not null default false,
  status text not null default 'not_started'
    check (status in ('not_started','hint','alone')),
  stage int not null default 0,
  next_revision date
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  topic_id uuid references topics on delete set null,
  area text not null
    check (area in ('workout','dsa','system_design','gate','college','people')),
  title text not null,
  minutes int not null default 30 check (minutes > 0),
  energy int not null default 2 check (energy between 1 and 3),
  must_do boolean not null default false,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  area text not null
    check (area in ('workout','dsa','system_design','gate','college','people')),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_exam boolean not null default false,
  check (ends_at > starts_at)
);

do $$
declare t text;
begin
  foreach t in array array['topics','tasks','events'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('create policy "own rows" on %I for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()))', t);
    execute format('alter publication supabase_realtime add table %I', t);
  end loop;
end $$;
