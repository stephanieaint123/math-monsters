-- Math Monsters: accounts setup.
-- Paste all of this into Supabase → SQL Editor → New query, then press Run.
-- It is safe to run again: it only adds what is missing and refreshes the functions.
--
-- What it stores about a student: first name, grade, a secret picture (a monster),
-- and game progress (battles, wins, sums right/wrong). No emails, no surnames.
-- Students never read tables directly: they go through the functions at the bottom,
-- which only ever return their own data.

-- ───────────── Tables ─────────────
create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  code        text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.students (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid not null references public.classes(id) on delete cascade,
  first_name    text not null check (char_length(btrim(first_name)) between 1 and 30),
  grade         int  not null default 3 check (grade between 3 and 6),
  picture       text not null,
  progress      jsonb not null default '{}'::jsonb check (pg_column_size(progress) < 20000),
  failed_tries  int not null default 0,
  locked_until  timestamptz,
  last_seen     timestamptz,
  created_at    timestamptz not null default now(),
  unique (class_id, first_name)
);
create index if not exists students_class_idx on public.students(class_id);

create table if not exists public.student_sessions (
  token_hash  bytea primary key,
  student_id  uuid not null references public.students(id) on delete cascade,
  expires_at  timestamptz not null
);
create index if not exists student_sessions_student_idx on public.student_sessions(student_id);

-- ───────────── Helpers ─────────────
-- The secret pictures are the 20 starter monsters.
create or replace function public.mm_pictures() returns text[]
language sql immutable set search_path = '' as $$
  select array['mossmunch','pebblepup','thornback','snapjaw','bramblebuck','fizzfox','grumblehog',
               'boltbot','gearling','clank','rivet','sparkplug','mendbot','tinkertank',
               'wisp','glimmer','sheetling','moanstone','hushmoth','grimsy']
$$;

-- Class codes: 6 letters/digits with no look-alikes (no 0/O, 1/I/L).
create or replace function public.mm_new_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(abc, 1 + floor(random() * length(abc))::int, 1);
    end loop;
    exit when not exists (select 1 from public.classes where code = c);
  end loop;
  return c;
end $$;

create or replace function public.mm_classes_before() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.code := public.mm_new_code();
    new.teacher_id := auth.uid();
  else
    new.code := old.code;            -- codes never change by accident
    new.teacher_id := old.teacher_id;
  end if;
  new.name := btrim(new.name);
  return new;
end $$;
drop trigger if exists mm_classes_before on public.classes;
create trigger mm_classes_before before insert or update on public.classes
  for each row execute function public.mm_classes_before();

create or replace function public.mm_students_before() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.first_name := btrim(new.first_name);
  if new.picture is null or not (new.picture = any(public.mm_pictures())) then
    if tg_op = 'UPDATE' and new.picture is not distinct from old.picture then
      null;
    else
      new.picture := (public.mm_pictures())[1 + floor(random() * 20)::int];
    end if;
  end if;
  return new;
end $$;
drop trigger if exists mm_students_before on public.students;
create trigger mm_students_before before insert or update on public.students
  for each row execute function public.mm_students_before();

-- ───────────── Who can see what ─────────────
alter table public.classes          enable row level security;
alter table public.students         enable row level security;
alter table public.student_sessions enable row level security;

revoke all on public.classes, public.students, public.student_sessions from anon, public;
revoke all on public.student_sessions from authenticated;
grant select, insert, update, delete on public.classes  to authenticated;
grant select, insert, update, delete on public.students to authenticated;

-- A teacher sees and changes only their own classes …
drop policy if exists "teacher owns class" on public.classes;
create policy "teacher owns class" on public.classes for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

-- … and only the students in those classes.
drop policy if exists "teacher owns students" on public.students;
create policy "teacher owns students" on public.students for all to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())))
  with check (exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())));

-- ───────────── Student sign-in (class code → name → picture) ─────────────
-- Step 1: the names in a class, for the "tap your name" screen. First names only.
create or replace function public.class_roster(p_code text)
returns table (id uuid, first_name text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.first_name
  from public.students s
  join public.classes c on c.id = s.class_id
  where c.code = upper(btrim(p_code))
  order by lower(s.first_name)
$$;

-- Step 2: check the picture. 5 wrong tries locks that student for 5 minutes.
create or replace function public.student_login(p_code text, p_student uuid, p_picture text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  s public.students;
  tok text;
begin
  select st.* into s
  from public.students st join public.classes c on c.id = st.class_id
  where st.id = p_student and c.code = upper(btrim(p_code))
  for update of st;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked',
      'wait', ceil(extract(epoch from s.locked_until - now()))::int);
  end if;
  if p_picture is distinct from s.picture then
    update public.students
      set failed_tries = case when s.failed_tries + 1 >= 5 then 0 else s.failed_tries + 1 end,
          locked_until = case when s.failed_tries + 1 >= 5 then now() + interval '5 minutes' else null end
      where id = s.id;
    return jsonb_build_object('ok', false, 'error', 'wrong',
      'tries_left', case when s.failed_tries + 1 >= 5 then 0 else 5 - (s.failed_tries + 1) end);
  end if;

  delete from public.student_sessions where expires_at < now();
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.student_sessions (token_hash, student_id, expires_at)
    values (sha256(convert_to(tok, 'UTF8')), s.id, now() + interval '12 hours');
  update public.students set failed_tries = 0, locked_until = null, last_seen = now() where id = s.id;
  return jsonb_build_object('ok', true, 'token', tok,
    'name', s.first_name, 'grade', s.grade, 'picture', s.picture, 'progress', s.progress);
end $$;

-- Who am I? (used when the game reopens)
create or replace function public.student_me(p_token text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok', true, 'name', s.first_name, 'grade', s.grade,
                            'picture', s.picture, 'progress', s.progress)
  from public.student_sessions x join public.students s on s.id = x.student_id
  where x.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) and x.expires_at > now()
$$;

-- Save progress (the game sends the whole progress object).
create or replace function public.student_save(p_token text, p_progress jsonb)
returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare sid uuid;
begin
  if p_progress is null or jsonb_typeof(p_progress) <> 'object' or pg_column_size(p_progress) >= 20000 then
    return false;
  end if;
  select x.student_id into sid from public.student_sessions x
  where x.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) and x.expires_at > now();
  if sid is null then return false; end if;
  update public.students set progress = p_progress, last_seen = now() where id = sid;
  return true;
end $$;

create or replace function public.student_logout(p_token text)
returns void
language sql volatile security definer set search_path = '' as $$
  delete from public.student_sessions
  where token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8'))
$$;

-- Only the sign-in functions are open to the website. Teachers also need the two
-- helpers, because adding a class or a student runs them.
revoke execute on function public.mm_pictures(), public.mm_new_code(),
  public.mm_classes_before(), public.mm_students_before() from public, anon;
grant execute on function public.mm_pictures(), public.mm_new_code() to authenticated;
revoke execute on function public.class_roster(text), public.student_login(text, uuid, text),
  public.student_me(text), public.student_save(text, jsonb), public.student_logout(text) from public;
grant execute on function public.class_roster(text), public.student_login(text, uuid, text),
  public.student_me(text), public.student_save(text, jsonb), public.student_logout(text) to anon, authenticated;
