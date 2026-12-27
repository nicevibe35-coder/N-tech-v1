-- Apply once to an existing N-Tech database to use Google profile names for
-- newly-created profiles. The main setup SQL already contains this definition.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  display text := left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    'New member'
  ), 60);
  generated text := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
begin
  begin
    insert into public.profiles (id, username, display_name)
    values (
      new.id,
      case when requested ~ '^[a-z0-9_]{3,30}$' then requested else generated end,
      display
    );
  exception when unique_violation then
    insert into public.profiles (id, username, display_name)
    values (new.id, generated, display)
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;
