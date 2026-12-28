-- Run this once, after 002_automatic_plan.sql.

-- Lets a plan item take topics from some sections only, such as "Aptitude".
alter table routines add column only_sections text;

-- False for study sessions that don't need to come back for revision.
alter table topics add column revise boolean not null default true;
