-- Run this entire file in Supabase Dashboard > SQL Editor.
-- Board rows are private to their signed-in owner. Board writes go through the
-- save_board_state RPC, which checks auth.uid() before replacing a board.

create table if not exists public.boards (
  id text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  name text not null default 'Kanban Board' check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Supports projects that already ran the earlier, unowned Kanban schema.
alter table public.boards
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

create unique index if not exists boards_one_per_user_idx
  on public.boards (user_id)
  where user_id is not null;

create table if not exists public.columns (
  id text primary key,
  board_id text not null references public.boards (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cards (
  id text primary key,
  column_id text not null references public.columns (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  details text not null default '',
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists columns_board_position_idx
  on public.columns (board_id, position);
create index if not exists cards_column_position_idx
  on public.cards (column_id, position);

alter table public.boards enable row level security;
alter table public.columns enable row level security;
alter table public.cards enable row level security;

drop policy if exists "Users can read their own boards" on public.boards;
create policy "Users can read their own boards"
  on public.boards for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read columns on their own boards" on public.columns;
create policy "Users can read columns on their own boards"
  on public.columns for select to authenticated
  using (
    exists (
      select 1 from public.boards
      where boards.id = columns.board_id
        and boards.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can read cards on their own boards" on public.cards;
create policy "Users can read cards on their own boards"
  on public.cards for select to authenticated
  using (
    exists (
      select 1
      from public.columns
      join public.boards on boards.id = columns.board_id
      where columns.id = cards.column_id
        and boards.user_id = (select auth.uid())
    )
  );

grant select on public.boards, public.columns, public.cards to authenticated;

create or replace function public.save_board_state(
  p_board_id text,
  p_columns jsonb
)
returns text
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_board_id text := p_board_id;
  v_column jsonb;
  v_card jsonb;
  v_column_id text;
  v_column_position integer;
  v_card_position integer;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to save a board.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_columns) <> 'array' then
    raise exception 'Board columns must be a JSON array.' using errcode = '22023';
  end if;

  if v_board_id is null then
    v_board_id := gen_random_uuid()::text;
    insert into public.boards (id, user_id, name)
    values (v_board_id, v_user_id, 'Kanban Board')
    on conflict (user_id) where user_id is not null do nothing;
    if not found then
      select id into v_board_id from public.boards where user_id = v_user_id;
    end if;
  else
    perform 1 from public.boards
    where id = v_board_id and user_id = v_user_id
    for update;
    if not found then
      raise exception 'Board not found or access denied.' using errcode = '42501';
    end if;
    update public.boards set updated_at = now() where id = v_board_id;
  end if;

  -- Replace the board contents in one transaction, keeping drag-and-drop order
  -- consistent even when several cards change columns at once.
  delete from public.cards
  where column_id in (select id from public.columns where board_id = v_board_id);
  delete from public.columns where board_id = v_board_id;

  for v_column, v_column_position in
    select value, (ordinality - 1)::integer
    from jsonb_array_elements(p_columns) with ordinality
  loop
    v_column_id := v_column ->> 'id';
    if coalesce(trim(v_column ->> 'title'), '') = '' then
      raise exception 'Column titles cannot be empty.' using errcode = '22023';
    end if;

    insert into public.columns (id, board_id, title, position)
    values (v_column_id, v_board_id, trim(v_column ->> 'title'), v_column_position);

    for v_card, v_card_position in
      select value, (ordinality - 1)::integer
      from jsonb_array_elements(coalesce(v_column -> 'cards', '[]'::jsonb)) with ordinality
    loop
      if coalesce(trim(v_card ->> 'title'), '') = '' then
        raise exception 'Card titles cannot be empty.' using errcode = '22023';
      end if;
      insert into public.cards (id, column_id, title, details, position)
      values (
        v_card ->> 'id',
        v_column_id,
        trim(v_card ->> 'title'),
        coalesce(v_card ->> 'details', ''),
        v_card_position
      );
    end loop;
  end loop;

  return v_board_id;
end;
$$;

revoke all on function public.save_board_state(text, jsonb) from public, anon;
grant execute on function public.save_board_state(text, jsonb) to authenticated;
