-- Citizen Engagement Platform schema
-- Run inside Supabase SQL editor or via `supabase db push`

-- Extensions -----------------------------------------------------------------
create extension if not exists "pgcrypto";

-- Profiles --------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  cpf text not null unique,
  state text,
  display_name text,
  role text not null default 'citizen' check (role in ('citizen','admin','verified')),
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cpf_value text;
  state_value text;
  display_name_value text;
  role_value text;
begin
  cpf_value := coalesce(new.raw_user_meta_data->>'cpf', '');
  state_value := new.raw_user_meta_data->>'state';
  display_name_value := new.raw_user_meta_data->>'display_name';
  role_value := coalesce(new.raw_user_meta_data->>'role', 'citizen');

  if role_value not in ('citizen','admin','verified') then
    role_value := 'citizen';
  end if;

  if cpf_value = '' then
    raise exception 'CPF é obrigatório para concluir o cadastro.';
  end if;

  insert into public.profiles (id, cpf, state, display_name, role)
  values (new.id, cpf_value, state_value, display_name_value, role_value)
  on conflict (id) do update
    set cpf = excluded.cpf,
        state = excluded.state,
        display_name = excluded.display_name,
        role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

-- Helper function to check if current user is admin ---------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role = 'admin'
      from public.profiles
      where id = auth.uid()
    ),
    false
  );
$$;

create or replace function public.is_verified()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role = 'verified'
      from public.profiles
      where id = auth.uid()
    ),
    false
  );
$$;

create or replace function public.can_manage_laws()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('admin','verified')
      from public.profiles
      where id = auth.uid()
    ),
    false
  );
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "Profiles are viewable by owner or admin"
  on public.profiles
  for select
  using (auth.uid() = id or is_admin());

create policy "Users insert their own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

create policy "Users update their own profile; admins update all"
  on public.profiles
  for update
  using (auth.uid() = id or is_admin())
  with check (auth.uid() = id or is_admin());

-- Laws ------------------------------------------------------------------------
create table if not exists public.laws (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  number text,
  origin text,
  state text,
  category text,
  status text not null check (status in ('draft','discussion','approved','rejected')),
  source_url text,
  file_path text,
  content_text text,
  ai_summary text,
  ai_summary_updated_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.laws enable row level security;

create policy "Anyone can read laws"
  on public.laws
  for select
  to public
  using (true);

create policy "Admins and verified users manage laws"
  on public.laws
  for all
  using (can_manage_laws())
  with check (can_manage_laws());

-- Comments --------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  law_id uuid not null references public.laws(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists comments_law_id_idx on public.comments (law_id);
create index if not exists comments_user_id_idx on public.comments (user_id);

alter table public.comments enable row level security;

create policy "Authenticated users can read comments"
  on public.comments
  for select
  to authenticated
  using (true);

create policy "Users insert their own comments"
  on public.comments
  for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own comments; admins delete all"
  on public.comments
  for delete
  using (auth.uid() = user_id or is_admin());

-- Comment summaries -----------------------------------------------------------
create table if not exists public.comment_summaries (
  id uuid primary key default gen_random_uuid(),
  law_id uuid not null references public.laws(id) on delete cascade,
  total_comments integer not null default 0,
  last_comment_id uuid references public.comments(id),
  summary_text text,
  sentiment jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists comment_summaries_law_id_updated_idx
  on public.comment_summaries (law_id, updated_at desc);

alter table public.comment_summaries enable row level security;

create policy "Authenticated users read summaries"
  on public.comment_summaries
  for select
  to authenticated
  using (true);

create policy "Summaries managed by admins or service role"
  on public.comment_summaries
  using (is_admin() or auth.role() = 'service_role')
  with check (is_admin() or auth.role() = 'service_role');

-- Stances (poll) --------------------------------------------------------------
create table if not exists public.stances (
  law_id uuid not null references public.laws(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stance text not null check (stance in ('for','against','neutral')),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (law_id, user_id)
);

alter table public.stances enable row level security;

create policy "Authenticated users read stances"
  on public.stances
  for select
  to authenticated
  using (true);

create policy "Users upsert their stance"
  on public.stances
  for insert
  with check (auth.uid() = user_id);

create policy "Users update their stance"
  on public.stances
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admins delete any stance"
  on public.stances
  for delete
  using (is_admin());

-- Forum ------------------------------------------------------------------------
create table if not exists public.forum_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  law_id uuid references public.laws(id) on delete set null,
  title text not null,
  content text not null,
  status text not null default 'open' check (status in ('open','locked','archived')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists forum_topics_user_id_idx on public.forum_topics (user_id);
create index if not exists forum_topics_law_id_idx on public.forum_topics (law_id);

alter table public.forum_topics enable row level security;

create policy "Anyone can read forum topics"
  on public.forum_topics
  for select
  using (true);

create policy "Authenticated users insert forum topics"
  on public.forum_topics
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners or admins update forum topics"
  on public.forum_topics
  for update
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "Owners or admins delete forum topics"
  on public.forum_topics
  for delete
  using (auth.uid() = user_id or is_admin());

create table if not exists public.forum_comments (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.forum_topics(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists forum_comments_topic_id_idx on public.forum_comments (topic_id);
create index if not exists forum_comments_user_id_idx on public.forum_comments (user_id);

alter table public.forum_comments enable row level security;

create policy "Anyone can read forum comments"
  on public.forum_comments
  for select
  using (true);

create policy "Authenticated users insert forum comments"
  on public.forum_comments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners or admins update forum comments"
  on public.forum_comments
  for update
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "Owners or admins delete forum comments"
  on public.forum_comments
  for delete
  using (auth.uid() = user_id or is_admin());

create table if not exists public.forum_comment_likes (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.forum_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint forum_comment_likes_comment_user_unique unique (comment_id, user_id)
);

create index if not exists forum_comment_likes_comment_id_idx on public.forum_comment_likes (comment_id);
create index if not exists forum_comment_likes_user_id_idx on public.forum_comment_likes (user_id);

alter table public.forum_comment_likes enable row level security;

create policy "Anyone can read comment likes"
  on public.forum_comment_likes
  for select
  using (true);

create policy "Authenticated users insert comment likes"
  on public.forum_comment_likes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners or admins delete comment likes"
  on public.forum_comment_likes
  for delete
  using (auth.uid() = user_id or is_admin());

