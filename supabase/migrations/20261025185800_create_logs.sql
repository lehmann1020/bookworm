-- logs: a reader's notes on a book. Publicly readable, owner-only write.
-- A log can exist only for a book in its author's library: the composite
-- foreign key enforces that, and removing the library row removes its logs.

create table public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  volume_id text not null,
  body text not null
    constraint logs_body_length
    check (char_length(btrim(body)) between 1 and 5000),
  rating smallint
    constraint logs_rating_range
    check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logs_library_item_fkey
    foreign key (user_id, volume_id)
    references public.library_items (user_id, volume_id)
    on delete cascade
);

-- Book page: logs for one book, newest first.
create index logs_volume_created_idx on public.logs (volume_id, created_at desc);
-- Composite FK lookups (cascade from library_items) and "my logs".
create index logs_user_volume_idx on public.logs (user_id, volume_id);

create trigger logs_set_updated_at
  before update on public.logs
  for each row execute function public.set_updated_at();

alter table public.logs enable row level security;

-- Table privileges: everyone can read. A reader can add and delete logs, and can
-- change only body and rating on an existing log.
revoke all on public.logs from anon, authenticated;
grant select on public.logs to anon, authenticated;
grant delete on public.logs to authenticated;
grant insert (user_id, volume_id, body, rating) on public.logs to authenticated;
grant update (body, rating) on public.logs to authenticated;

create policy logs_select_public
  on public.logs for select
  to anon, authenticated
  using (true);

create policy logs_insert_own
  on public.logs for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy logs_update_own
  on public.logs for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy logs_delete_own
  on public.logs for delete
  to authenticated
  using (user_id = (select auth.uid()));
