-- Private content-schedule dashboard at samihagwa.com/whales. Owner-only.
create table public.whales_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
comment on table public.whales_content is 'Owner-only content schedule dashboard (samihagwa.com/whales). One row per content item; data holds the item JSON.';

alter table public.whales_content enable row level security;

revoke all on public.whales_content from anon;
grant select, insert, update, delete on public.whales_content to authenticated;

create policy "whales owner select" on public.whales_content for select to authenticated
  using ((select auth.uid()) = '973d334e-7538-40d2-8662-29ff268f51eb'::uuid);
create policy "whales owner insert" on public.whales_content for insert to authenticated
  with check ((select auth.uid()) = '973d334e-7538-40d2-8662-29ff268f51eb'::uuid);
create policy "whales owner update" on public.whales_content for update to authenticated
  using ((select auth.uid()) = '973d334e-7538-40d2-8662-29ff268f51eb'::uuid)
  with check ((select auth.uid()) = '973d334e-7538-40d2-8662-29ff268f51eb'::uuid);
create policy "whales owner delete" on public.whales_content for delete to authenticated
  using ((select auth.uid()) = '973d334e-7538-40d2-8662-29ff268f51eb'::uuid);

create function public.whales_content_touch() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.whales_content_touch() from public, anon, authenticated;
create trigger whales_content_touch before update on public.whales_content
  for each row execute function public.whales_content_touch();
