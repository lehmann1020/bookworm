-- profiles: one row per auth user, display name only (never the email).
-- Publicly readable so the book page can show who wrote a log.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    constraint profiles_display_name_length
    check (char_length(display_name) between 1 and 40 and display_name = btrim(display_name)),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Table privileges: anon reads only; authenticated reads and edits its own display name.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy profiles_select_public
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No insert or delete policies: the signup trigger inserts, and deleting the
-- auth user cascades to the profile.

-- Create the profile at signup from the display_name signup metadata.
-- A missing or blank name aborts the signup. The email is never used.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  if name = '' then
    raise exception 'display_name is required';
  end if;
  if char_length(name) > 40 then
    raise exception 'display_name must be 40 characters or fewer';
  end if;

  insert into public.profiles (id, display_name) values (new.id, name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
