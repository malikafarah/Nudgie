-- Run this once, after 001_schema.sql.

-- What you do in a normal week. Nudgie turns this into tasks each morning.
create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  area text not null
    check (area in ('workout','dsa','system_design','gate','college','people')),
  title text not null,
  from_topics boolean not null default false, -- take the next items from Topics
  per_day int[] not null check (cardinality(per_day) = 7), -- Sunday first
  minutes int not null default 45 check (minutes > 0),
  energy int not null default 2 check (energy between 1 and 3),
  position int not null default 0 -- the order on the plan screen
);

-- Tasks that Nudgie added. It may move or remove these, but never yours.
alter table tasks add column auto boolean not null default false;

-- One row per planned day, so two devices can't both plan it.
create table plan_days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  primary key (user_id, day)
);

do $$
declare t text;
begin
  foreach t in array array['routines','plan_days'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('create policy "own rows" on %I for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter publication supabase_realtime add table routines;

-- Saves a day's plan all at once, or not at all. Returns false if the day was
-- already planned, unless "again" is true. It runs with the caller's own
-- rights, so the "own rows" rules above still apply.
create function save_plan(
  plan_day date,
  add_tasks jsonb,
  carry_ids uuid[],
  drop_ids uuid[],
  again boolean default false
) returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into plan_days (day) values (plan_day) on conflict do nothing;
  if not found and not again then
    return false;
  end if;

  delete from tasks where id = any(drop_ids) and auto and completed_at is null;
  update tasks set due_date = plan_day where id = any(carry_ids);
  insert into tasks (topic_id, area, title, minutes, energy, must_do, due_date, auto)
  select t.topic_id, t.area, t.title, t.minutes, t.energy, t.must_do, plan_day, true
  from jsonb_to_recordset(add_tasks) as t(
    topic_id uuid, area text, title text, minutes int, energy int, must_do boolean
  );
  return true;
end $$;

grant execute on function save_plan to authenticated;
