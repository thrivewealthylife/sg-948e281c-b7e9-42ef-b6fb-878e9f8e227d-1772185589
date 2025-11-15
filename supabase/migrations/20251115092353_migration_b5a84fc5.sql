-- Create table for backup metadata and fallback storage
create extension if not exists pgcrypto;

create table if not exists public.user_backups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('supabase','supabase_table','google','dropbox','onedrive')),
  storage_path text,
  size bigint,
  encrypted boolean default false,
  data jsonb,
  created_at timestamptz default now()
);

alter table public.user_backups enable row level security;

do $$
begin
  create policy user_backups_select_own on public.user_backups
    for select
    to authenticated
    using (auth.uid() = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy user_backups_insert_own on public.user_backups
    for insert
    to authenticated
    with check (auth.uid() = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy user_backups_update_own on public.user_backups
    for update
    to authenticated
    using (auth.uid() = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy user_backups_delete_own on public.user_backups
    for delete
    to authenticated
    using (auth.uid() = user_id);
exception when duplicate_object then null;
end $$;

-- Ensure storage bucket exists
insert into storage.buckets (id, name, public)
values ('user-backups', 'user-backups', false)
on conflict (id) do nothing;

-- Storage object policies: restrict access to "userId/..." within the user-backups bucket
do $$
begin
  create policy "user-backups select own" on storage.objects
    for select
    to authenticated
    using (
      bucket_id = 'user-backups'
      and split_part(name, '/', 1) = auth.uid()::text
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "user-backups insert own" on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'user-backups'
      and split_part(name, '/', 1) = auth.uid()::text
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "user-backups update own" on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'user-backups'
      and split_part(name, '/', 1) = auth.uid()::text
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "user-backups delete own" on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'user-backups'
      and split_part(name, '/', 1) = auth.uid()::text
    );
exception when duplicate_object then null;
end $$;