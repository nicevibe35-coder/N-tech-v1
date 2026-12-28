-- Notifications and per-account notification preferences.
-- Safe to apply repeatedly. Existing application tables and triggers are untouched.

alter table public.profiles
  add column if not exists notification_preferences jsonb not null
    default '{"post_activity":true,"project_updates":true,"course_updates":true}'::jsonb;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications (user_id, created_at desc) where read = false;

alter table public.notifications enable row level security;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.notifications from public, anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (read) on table public.notifications to authenticated;

create or replace function public.notify_post_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
begin
  if tg_table_name = 'post_likes' then
    select p.author_id into recipient
    from public.posts p where p.id = new.post_id;

    if recipient is not null
       and recipient <> new.user_id
       and coalesce((select pr.notification_preferences -> 'post_activity'
                     from public.profiles pr where pr.id = recipient), 'true'::jsonb) <> 'false'::jsonb then
      insert into public.notifications (user_id, type, title, body, link)
      values (recipient, 'post_like', 'Someone liked your post', 'Your post received a new like.',
              '/blog/posts/' || new.post_id::text);
    end if;
  else
    select p.author_id into recipient
    from public.posts p where p.id = new.post_id;

    if recipient is not null
       and recipient <> new.author_id
       and coalesce((select pr.notification_preferences -> 'post_activity'
                     from public.profiles pr where pr.id = recipient), 'true'::jsonb) <> 'false'::jsonb then
      insert into public.notifications (user_id, type, title, body, link)
      values (recipient, 'post_comment', 'New comment on your post', left(new.body, 180),
              '/blog/posts/' || new.post_id::text);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists notifications_on_post_like on public.post_likes;
create trigger notifications_on_post_like
  after insert on public.post_likes
  for each row execute function public.notify_post_activity();

drop trigger if exists notifications_on_comment on public.comments;
create trigger notifications_on_comment
  after insert on public.comments
  for each row execute function public.notify_post_activity();

create or replace function public.notify_accepted_join_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status is distinct from new.status
     and coalesce((select p.notification_preferences -> 'project_updates'
                   from public.profiles p where p.id = new.user_id), 'true'::jsonb) <> 'false'::jsonb then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.user_id, 'join_request_accepted', 'Project request accepted',
            'Your request to join a project was accepted.',
            '/projects/' || new.project_id::text);
  end if;
  return new;
end;
$$;

drop trigger if exists notifications_on_join_request_accepted on public.join_requests;
create trigger notifications_on_join_request_accepted
  after update of status on public.join_requests
  for each row execute function public.notify_accepted_join_request();

create or replace function public.notify_published_track()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'published'
     or (tg_op = 'UPDATE' and old.status = 'published') then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, body, link)
  select p.id, 'course_published', 'New course available', new.title || ' is now published.',
         '/courses/' || new.slug
  from public.profiles p
  where coalesce(p.notification_preferences -> 'course_updates', 'true'::jsonb) <> 'false'::jsonb;
  return new;
end;
$$;

drop trigger if exists notifications_on_track_published on public.tracks;
create trigger notifications_on_track_published
  after insert or update of status on public.tracks
  for each row execute function public.notify_published_track();

notify pgrst, 'reload schema';
