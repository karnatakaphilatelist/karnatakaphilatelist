-- Reporting for public notes (Google Play requires user-generated content to be reportable).
-- Reports live in a table nobody can read through the API; people report through the function below.
create table if not exists public.note_reports (
  id             bigint generated always as identity primary key,
  reporter_id    uuid not null references auth.users (id) on delete cascade,
  author_id      uuid not null references auth.users (id) on delete cascade,
  post_office_id bigint not null references public.post_offices (id) on delete cascade,
  reason         text not null default '' check (char_length(reason) <= 500),
  created_at     timestamptz not null default now(),
  unique (reporter_id, author_id, post_office_id)
);
alter table public.note_reports enable row level security;
-- No policies on purpose: only report_public_note() writes, and the dashboard reads.

create or replace function public.report_public_note(p_office_id bigint, p_author_id uuid, p_reason text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to report a note';
  end if;
  if auth.uid() = p_author_id then
    return;
  end if;
  insert into public.note_reports (reporter_id, author_id, post_office_id, reason)
  values (auth.uid(), p_author_id, p_office_id, left(coalesce(p_reason, ''), 500))
  on conflict do nothing;
end;
$$;
revoke all on function public.report_public_note(bigint, uuid, text) from public;
grant execute on function public.report_public_note(bigint, uuid, text) to authenticated;

-- Hide a note from the person who reported it right away, and from everyone once three people have.
create or replace function public.public_notes_for_office(p_office_id bigint)
returns table (
  user_id uuid,
  visited_at date,
  note text,
  photo_path text,
  full_name text,
  avatar_url text
)
language sql
stable
security definer
set search_path = public
as $$
  select v.user_id, v.visited_at, v.note, v.photo_path, p.full_name, p.avatar_url
  from public.visits v
  left join public.profiles p on p.id = v.user_id
  where v.post_office_id = p_office_id
    and v.is_public
    and v.note is not null
    and btrim(v.note) <> ''
    and not exists (
      select 1 from public.note_reports r
      where r.author_id = v.user_id and r.post_office_id = v.post_office_id
        and r.reporter_id = auth.uid()
    )
    and (
      select count(*) from public.note_reports r
      where r.author_id = v.user_id and r.post_office_id = v.post_office_id
    ) < 3
  order by v.visited_at desc, v.created_at desc
  limit 100;
$$;
revoke all on function public.public_notes_for_office(bigint) from public;
grant execute on function public.public_notes_for_office(bigint) to anon, authenticated;
