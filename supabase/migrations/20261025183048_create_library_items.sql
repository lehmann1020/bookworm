-- library_items: a reader's private library. Owner-only for every command.
-- The unique (user_id, volume_id) also serves as the target of the composite
-- foreign key that logs will use.

-- Shared helper that keeps updated_at current.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  volume_id text not null
    constraint library_items_volume_id_length
    check (char_length(volume_id) between 1 and 64),
  status text not null default 'want_to_read'
    constraint library_items_status_valid
    check (status in ('want_to_read', 'reading', 'finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint library_items_user_volume_key unique (user_id, volume_id)
);

create index library_items_user_status_idx on public.library_items (user_id, status);

create trigger library_items_set_updated_at
  before update on public.library_items
  for each row execute function public.set_updated_at();

alter table public.library_items enable row level security;

-- Table privileges: anon gets nothing. A reader can read, add, and delete rows,
-- and can change only the status of an existing row.
revoke all on public.library_items from anon, authenticated;
grant select, delete on public.library_items to authenticated;
grant insert (user_id, volume_id, status) on public.library_items to authenticated;
grant update (status) on public.library_items to authenticated;

create policy library_items_select_own
  on public.library_items for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy library_items_insert_own
  on public.library_items for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy library_items_update_own
  on public.library_items for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy library_items_delete_own
  on public.library_items for delete
  to authenticated
  using (user_id = (select auth.uid()));
