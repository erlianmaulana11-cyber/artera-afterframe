-- ARTERA AFTERFRAME: skema awal (Phase 3).

-- ---------- Tabel ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Saya',
  avatar_url text,
  accent_color text not null default '#a78bfa' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  timezone text not null default 'Asia/Jakarta'
);

create table public.movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  title text not null,
  original_title text not null default '',
  poster_path text,
  backdrop_path text,
  synopsis text not null default '',
  release_date date,
  genres text[] not null default '{}',
  runtime integer not null default 0 check (runtime >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tmdb_id),
  unique (id, user_id)
);

create table public.tv_series (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  title text not null,
  original_title text not null default '',
  poster_path text,
  backdrop_path text,
  synopsis text not null default '',
  first_air_date date,
  genres text[] not null default '{}',
  total_seasons integer,
  total_episodes integer,
  status text not null check (status in ('plan_to_watch', 'watching', 'completed', 'on_hold', 'dropped')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tmdb_id),
  unique (id, user_id)
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  series_id uuid not null,
  tmdb_id integer not null,
  season_number integer not null check (season_number >= 0),
  name text not null,
  air_date date,
  poster_path text,
  removed_from_tmdb_at timestamptz,
  unique (user_id, tmdb_id),
  unique (id, user_id),
  foreign key (series_id, user_id) references public.tv_series (id, user_id) on delete cascade
);
create index on public.seasons (series_id, user_id);

create table public.episodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  season_id uuid not null,
  tmdb_id integer not null,
  episode_number integer not null,
  title text not null,
  air_date date,
  runtime integer not null default 0 check (runtime >= 0),
  removed_from_tmdb_at timestamptz,
  unique (user_id, tmdb_id),
  unique (id, user_id),
  foreign key (season_id, user_id) references public.seasons (id, user_id) on delete cascade
);
create index on public.episodes (season_id, user_id);

create table public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  movie_id uuid,
  episode_id uuid,
  watched_on date not null,
  check (num_nonnulls(movie_id, episode_id) = 1),
  unique (movie_id, user_id, watched_on),
  unique (episode_id, user_id, watched_on),
  foreign key (movie_id, user_id) references public.movies (id, user_id) on delete cascade,
  foreign key (episode_id, user_id) references public.episodes (id, user_id) on delete cascade
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  movie_id uuid,
  season_id uuid,
  story numeric(2,1) check (story between 0 and 5 and story * 2 = trunc(story * 2)),
  acting numeric(2,1) check (acting between 0 and 5 and acting * 2 = trunc(acting * 2)),
  visual numeric(2,1) check (visual between 0 and 5 and visual * 2 = trunc(visual * 2)),
  sound numeric(2,1) check (sound between 0 and 5 and sound * 2 = trunc(sound * 2)),
  enjoyment numeric(2,1) check (enjoyment between 0 and 5 and enjoyment * 2 = trunc(enjoyment * 2)),
  overall numeric(2,1) generated always as (round((story + acting + visual + sound + enjoyment) / 5, 1)) stored,
  check (num_nonnulls(movie_id, season_id) = 1),
  check (num_nonnulls(story, acting, visual, sound, enjoyment) >= 1),
  unique (movie_id, user_id),
  unique (season_id, user_id),
  foreign key (movie_id, user_id) references public.movies (id, user_id) on delete cascade,
  foreign key (season_id, user_id) references public.seasons (id, user_id) on delete cascade
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  movie_id uuid,
  series_id uuid,
  season_id uuid,
  thoughts text not null default '',
  liked text not null default '',
  disliked text not null default '',
  moments text not null default '',
  check (num_nonnulls(movie_id, series_id, season_id) = 1),
  check (btrim(thoughts || liked || disliked || moments) <> ''),
  unique (movie_id, user_id),
  unique (series_id, user_id),
  unique (season_id, user_id),
  foreign key (movie_id, user_id) references public.movies (id, user_id) on delete cascade,
  foreign key (series_id, user_id) references public.tv_series (id, user_id) on delete cascade,
  foreign key (season_id, user_id) references public.seasons (id, user_id) on delete cascade
);

create table public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  movie_id uuid,
  series_id uuid,
  added_at timestamptz not null default now(),
  check (num_nonnulls(movie_id, series_id) = 1),
  unique (movie_id, user_id),
  unique (series_id, user_id),
  foreign key (movie_id, user_id) references public.movies (id, user_id) on delete cascade,
  foreign key (series_id, user_id) references public.tv_series (id, user_id) on delete cascade
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  movie_id uuid,
  series_id uuid,
  added_at timestamptz not null default now(),
  check (num_nonnulls(movie_id, series_id) = 1),
  unique (movie_id, user_id),
  unique (series_id, user_id),
  foreign key (movie_id, user_id) references public.movies (id, user_id) on delete cascade,
  foreign key (series_id, user_id) references public.tv_series (id, user_id) on delete cascade
);

-- Index untuk kolom user_id yang tidak berada di depan index lain.
create index on public.watch_history (user_id);
create index on public.ratings (user_id);
create index on public.reviews (user_id);
create index on public.watchlist (user_id);
create index on public.favorites (user_id);

-- ---------- RLS dan grant ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','movies','tv_series','seasons','episodes','watch_history','ratings','reviews','watchlist','favorites'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t = 'profiles' then
      execute 'create policy owner_only on public.profiles for all to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id)';
      execute 'grant select, update on public.profiles to authenticated';
    else
      execute format('create policy owner_only on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    end if;
  end loop;
end $$;

-- ---------- Profil otomatis ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- ---------- updated_at ----------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger movies_updated before update on public.movies for each row execute function public.set_updated_at();
create trigger series_updated before update on public.tv_series for each row execute function public.set_updated_at();

-- ---------- Konsistensi Watchlist ----------
create function public.series_has_history(p_series uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.watch_history w
    join public.episodes e on e.id = w.episode_id
    join public.seasons s on s.id = e.season_id
    where s.series_id = p_series
  )
$$;

create function public.guard_watchlist() returns trigger
language plpgsql set search_path = '' as $$
declare v_status text;
begin
  if new.movie_id is not null then
    perform 1 from public.movies where id = new.movie_id for update;
    if exists (select 1 from public.watch_history where movie_id = new.movie_id) then
      raise exception 'Film yang sudah ditonton tidak bisa masuk Watchlist.';
    end if;
  else
    select status into v_status from public.tv_series where id = new.series_id for update;
    if v_status is distinct from 'plan_to_watch' then
      raise exception 'Hanya series berstatus Plan to Watch yang ada di Watchlist.';
    end if;
  end if;
  return new;
end $$;
create trigger watchlist_guard before insert or update on public.watchlist
  for each row execute function public.guard_watchlist();

create function public.on_history_added() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.movie_id is not null then
    delete from public.watchlist where movie_id = new.movie_id;
  else
    update public.tv_series set status = 'watching'
    where status = 'plan_to_watch' and id = (
      select s.series_id from public.episodes e join public.seasons s on s.id = e.season_id where e.id = new.episode_id
    );
  end if;
  return new;
end $$;
create trigger history_added after insert on public.watch_history
  for each row execute function public.on_history_added();

create function public.guard_series_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'plan_to_watch' and public.series_has_history(new.id) then
    raise exception 'Series yang sudah punya riwayat tontonan tidak bisa menjadi Plan to Watch.';
  end if;
  return new;
end $$;
create trigger series_status_guard before update of status on public.tv_series
  for each row execute function public.guard_series_status();

create function public.sync_series_watchlist() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'plan_to_watch' then
    insert into public.watchlist (user_id, series_id) values (new.user_id, new.id)
    on conflict (series_id, user_id) do nothing;
  else
    delete from public.watchlist where series_id = new.id;
  end if;
  return new;
end $$;
create trigger series_watchlist after insert or update of status on public.tv_series
  for each row execute function public.sync_series_watchlist();

-- Diperiksa di akhir transaksi.
create function public.check_movie_has_home() returns trigger
language plpgsql set search_path = '' as $$
declare v_movie uuid;
begin
  if tg_table_name = 'movies' then v_movie := new.id; else v_movie := old.movie_id; end if;
  if v_movie is not null
    and exists (select 1 from public.movies where id = v_movie)
    and not exists (select 1 from public.watch_history where movie_id = v_movie)
    and not exists (select 1 from public.watchlist where movie_id = v_movie) then
    raise exception 'Film harus punya riwayat tontonan atau ada di Watchlist.';
  end if;
  return null;
end $$;
create constraint trigger movie_has_home after insert on public.movies
  deferrable initially deferred for each row execute function public.check_movie_has_home();
create constraint trigger history_keeps_home after delete or update on public.watch_history
  deferrable initially deferred for each row execute function public.check_movie_has_home();
create constraint trigger watchlist_keeps_home after delete or update on public.watchlist
  deferrable initially deferred for each row execute function public.check_movie_has_home();

create function public.check_series_listed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.series_id is not null
    and exists (select 1 from public.tv_series where id = old.series_id and status = 'plan_to_watch')
    and not exists (select 1 from public.watchlist where series_id = old.series_id) then
    raise exception 'Series berstatus Plan to Watch harus ada di Watchlist.';
  end if;
  return null;
end $$;
create constraint trigger watchlist_keeps_series after delete or update on public.watchlist
  deferrable initially deferred for each row execute function public.check_series_listed();

-- ---------- Menyimpan perubahan sekaligus ----------
-- Aplikasi mengirim baris yang ditambah/diubah dan ID yang dihapus. Semuanya
-- berhasil atau batal dalam satu transaksi, dan tetap tunduk pada RLS.
-- p_replace = true dipakai saat import: semua data lama dihapus dulu.
create function public.apply_changes(p_upserts jsonb default '{}', p_deletes jsonb default '{}', p_replace boolean default false)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_table text;
  v_rows jsonb;
  v_columns text;
  v_updates text;
begin
  if v_user is null then raise exception 'Harus login.'; end if;

  if p_replace then
    delete from public.movies where user_id = v_user;
    delete from public.tv_series where user_id = v_user;
  end if;

  if p_upserts ? 'profiles' then
    update public.profiles p set
      display_name = r ->> 'display_name', accent_color = r ->> 'accent_color', timezone = r ->> 'timezone'
    from jsonb_array_elements(p_upserts -> 'profiles') r
    where p.id = v_user;
  end if;

  -- Hapus dari anak ke induk.
  foreach v_table in array array['watch_history','ratings','reviews','watchlist','favorites','episodes','seasons','tv_series','movies'] loop
    if p_deletes ? v_table then
      execute format('delete from public.%I where user_id = $1 and id in (select value::uuid from jsonb_array_elements_text($2))', v_table)
        using v_user, p_deletes -> v_table;
    end if;
  end loop;

  -- Simpan dari induk ke anak.
  foreach v_table in array array['movies','tv_series','seasons','episodes','watch_history','ratings','reviews','watchlist','favorites'] loop
    v_rows := p_upserts -> v_table;
    continue when v_rows is null or jsonb_array_length(v_rows) = 0;

    select jsonb_agg(r || jsonb_build_object('user_id', v_user)) into v_rows from jsonb_array_elements(v_rows) r;

    -- Watchlist untuk series bisa sudah dibuat trigger; ganti dengan baris kiriman aplikasi.
    if v_table = 'watchlist' then
      delete from public.watchlist w using jsonb_populate_recordset(null::public.watchlist, v_rows) n
      where w.user_id = v_user and w.id <> n.id and (w.movie_id = n.movie_id or w.series_id = n.series_id);
    end if;

    select string_agg(quote_ident(attname), ', '), string_agg(format('%1$I = excluded.%1$I', attname), ', ')
      into v_columns, v_updates
    from pg_catalog.pg_attribute
    where attrelid = format('public.%I', v_table)::regclass and attnum > 0 and not attisdropped and attgenerated = ''
      and exists (select 1 from jsonb_array_elements(v_rows) r where r ? attname);

    execute format(
      'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) on conflict (id) do update set %3$s',
      v_table, v_columns, v_updates
    ) using v_rows;
  end loop;
end $$;
revoke all on function public.apply_changes(jsonb, jsonb, boolean) from public, anon;
grant execute on function public.apply_changes(jsonb, jsonb, boolean) to authenticated;
revoke all on function public.series_has_history(uuid) from public, anon;
grant execute on function public.series_has_history(uuid) to authenticated;
