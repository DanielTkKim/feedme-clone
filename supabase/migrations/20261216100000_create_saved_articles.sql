-- Saved articles: a per-user snapshot of a conversion result, owner-only via RLS.
create table public.saved_articles (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text not null default '',
  source_url text not null,
  domain text not null,
  markdown text not null,
  saved_at timestamptz not null default now(),

  primary key (id),
  -- One row per URL per user. Saving the same URL again overwrites the row.
  unique (user_id, source_url)
);

-- The list screen reads one user's rows newest first.
create index saved_articles_user_saved_at_idx
  on public.saved_articles (user_id, saved_at desc);

alter table public.saved_articles enable row level security;

-- Default privileges on this project grant every table privilege to anon and
-- authenticated. Reset them, then allow only what the app needs. Ownership
-- (user_id) and the row id are fixed at insert time.
revoke all on public.saved_articles from anon, authenticated;
grant select, insert, delete on public.saved_articles to authenticated;
grant update (title, author, source_url, domain, markdown, saved_at)
  on public.saved_articles to authenticated;
grant select, insert, update, delete on public.saved_articles to service_role;

create policy "Users can view their own saved articles"
on public.saved_articles for select
to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can save their own articles"
on public.saved_articles for insert
to authenticated
with check ( (select auth.uid()) = user_id );

create policy "Users can overwrite their own saved articles"
on public.saved_articles for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own saved articles"
on public.saved_articles for delete
to authenticated
using ( (select auth.uid()) = user_id );
