create table if not exists public.room_members (
  email text primary key,
  role text not null check (role in ('editor', 'member'))
);

alter table public.room_members enable row level security;
revoke all on public.room_members from anon, authenticated;
grant select on public.room_members to authenticated;

create or replace function public.is_room_member()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.room_members
    where lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

create or replace function public.is_room_editor()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.room_members
    where lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
      and role = 'editor'
  );
$$;

revoke all on function public.is_room_member() from public, anon;
revoke all on function public.is_room_editor() from public, anon;
grant execute on function public.is_room_member() to authenticated;
grant execute on function public.is_room_editor() to authenticated;

drop policy if exists "Room members can read their own membership" on public.room_members;
create policy "Room members can read their own membership"
  on public.room_members for select to authenticated
  using (lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))));

insert into public.room_members (email, role) values
  ('email-stoberery@mericano.com', 'editor'),
  ('email-narenprince@coffearen.com', 'member')
on conflict (email) do update set role = excluded.role;

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_email text not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.chat_messages enable row level security;
revoke all on public.chat_messages from anon, authenticated;
grant select, insert on public.chat_messages to authenticated;

drop policy if exists "Room members can read messages" on public.chat_messages;
create policy "Room members can read messages"
  on public.chat_messages for select to authenticated
  using (public.is_room_member());

drop policy if exists "Room members can send messages as themselves" on public.chat_messages;
create policy "Room members can send messages as themselves"
  on public.chat_messages for insert to authenticated
  with check (
    public.is_room_member()
    and lower(trim(sender_email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );

create table if not exists public.quarterly_note (
  id integer primary key check (id = 1),
  body text not null default '',
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);

insert into public.quarterly_note (id, body, updated_at, updated_by)
values (1, '', now() - interval '3 months', '')
on conflict (id) do nothing;

alter table public.quarterly_note enable row level security;
revoke all on public.quarterly_note from anon, authenticated;
grant select on public.quarterly_note to authenticated;

drop policy if exists "Room members can read the note" on public.quarterly_note;
create policy "Room members can read the note"
  on public.quarterly_note for select to authenticated
  using (public.is_room_member());

create or replace function public.save_quarterly_note(note_text text)
returns table (body text, updated_at timestamptz, updated_by text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  previous_update timestamptz;
begin
  if not public.is_room_editor() then
    raise exception 'Hanya editor yang dapat mengubah catatan.';
  end if;

  if char_length(note_text) > 5000 then
    raise exception 'Catatan maksimal 5000 karakter.';
  end if;

  select q.updated_at into previous_update
  from public.quarterly_note q
  where q.id = 1
  for update;

  if previous_update is null then
    raise exception 'Catatan belum tersedia.';
  end if;

  if previous_update > now() - interval '3 months' then
    raise exception 'Catatan baru dapat diubah setelah jeda 3 bulan.';
  end if;

  return query
  update public.quarterly_note q
  set body = note_text,
      updated_at = now(),
      updated_by = lower(auth.jwt() ->> 'email')
  where q.id = 1
  returning q.body, q.updated_at, q.updated_by;
end;
$$;

revoke all on function public.save_quarterly_note(text) from public, anon;
grant execute on function public.save_quarterly_note(text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end;
$$;
