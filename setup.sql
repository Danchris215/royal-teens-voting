-- Royal Teens Ball voting. Paste into Supabase > SQL Editor and run once.
-- FIRST: replace YOUR-EMAIL@example.com below with your own email.

create table settings (
  id int primary key default 1 check (id = 1),
  admin_email text not null,
  voting_open boolean not null default false
);
insert into settings (admin_email) values ('YOUR-EMAIL@example.com');

create table categories (id int primary key, name text not null);
insert into categories values
 (1,'Mr Teens Ball'), (2,'Mrs Teens Ball'), (3,'Teenager of the Year'),
 (4,'The Rising Star (13-15)'), (5,'Outstanding Talent'),
 (6,'Fashion Icon (Male)'), (7,'Fashion Icon (Female)'),
 (8,'Faith and Commitment'), (9,'The Act of Service');

create table nominees (
  id bigint generated always as identity primary key,
  category_id int not null references categories,
  name text not null check (length(trim(name)) between 1 and 80),
  unique (category_id, name),
  unique (id, category_id)
);

create table codes (
  code text primary key,
  label text not null default '',
  created_at timestamptz not null default now()
);

-- The primary key is what stops double voting: one vote per code per category.
create table votes (
  code text not null references codes,
  category_id int not null,
  nominee_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (code, category_id),
  foreign key (nominee_id, category_id) references nominees (id, category_id)
);

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from settings
    where lower(admin_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

alter table settings enable row level security;
alter table categories enable row level security;
alter table nominees enable row level security;
alter table codes enable row level security;
alter table votes enable row level security;  -- no policies: nobody edits votes

revoke all on settings, categories, nominees, codes, votes from anon, authenticated;
grant select, update (voting_open) on settings to authenticated;
grant select on categories to authenticated;
grant select, insert, delete on nominees to authenticated;
grant select, delete on codes to authenticated;

create policy admin_settings on settings for all to authenticated using (is_admin()) with check (is_admin());
create policy admin_categories on categories for select to authenticated using (is_admin());
create policy admin_nominees on nominees for all to authenticated using (is_admin()) with check (is_admin());
create policy admin_codes on codes for all to authenticated using (is_admin()) with check (is_admin());

-- Voters never touch tables. Nominee names are only shown to someone with a valid code.
create function get_ballot(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
begin
  if not exists (select 1 from codes where code = c) then
    raise exception 'That code is not valid.';
  end if;
  if not (select voting_open from settings) then
    raise exception 'Voting is not open right now.';
  end if;
  return (select json_agg(json_build_object(
      'id', k.id, 'name', k.name,
      'voted', exists (select 1 from votes v where v.code = c and v.category_id = k.id),
      'nominees', coalesce((select json_agg(json_build_object('id', n.id, 'name', n.name) order by n.name)
                            from nominees n where n.category_id = k.id), '[]'::json)
    ) order by k.id) from categories k);
end $$;

-- p_choices looks like {"1": 12, "3": 40}  (category id : nominee id)
create function cast_votes(p_code text, p_choices jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
  n int;
begin
  if not exists (select 1 from codes where code = c) then
    raise exception 'That code is not valid.';
  end if;
  if not (select voting_open from settings) then
    raise exception 'Voting is not open right now.';
  end if;
  if jsonb_typeof(p_choices) <> 'object' then raise exception 'Invalid ballot.'; end if;
  if exists (select 1 from votes where code = c) then
    raise exception 'This code has already voted.';
  end if;
  if exists (select 1 from categories k
             where exists (select 1 from nominees x where x.category_id = k.id)
               and not (p_choices ? k.id::text)) then
    raise exception 'Please choose a nominee in every category.';
  end if;
  insert into votes (code, category_id, nominee_id)
    select c, key::int, value::bigint from jsonb_each_text(p_choices);
  get diagnostics n = row_count;
  return n;
exception
  when unique_violation then raise exception 'This code has already voted.';
  when foreign_key_violation then raise exception 'A selected nominee is no longer available. Reload and try again.';
end $$;

create function generate_codes(p_count int, p_label text default '') returns int
language plpgsql security definer set search_path = public as $$
declare alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  made int := 0; c text; b bytea; i int; n int;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if p_count is null or p_count < 1 or p_count > 2000 then
    raise exception 'Choose between 1 and 2000 codes';
  end if;
  while made < p_count loop
    b := uuid_send(gen_random_uuid()); c := '';
    foreach i in array array[0,1,2,3,4,5,10,11] loop
      c := c || substr(alphabet, get_byte(b, i) % 31 + 1, 1);
    end loop;
    insert into codes (code, label) values (c, coalesce(p_label,'')) on conflict do nothing;
    get diagnostics n = row_count; made := made + n;
  end loop;
  return made;
end $$;

create function get_results() returns table (category_id int, category text, nominee text, total bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  return query select k.id, k.name, n.name, count(v.code)
    from categories k join nominees n on n.category_id = k.id
    left join votes v on v.nominee_id = n.id
    group by k.id, k.name, n.id, n.name order by k.id, count(v.code) desc, n.name;
end $$;

create function code_status() returns table (code text, label text, categories_voted bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  return query select c.code, c.label, count(v.category_id)
    from codes c left join votes v on v.code = c.code
    group by c.code, c.label, c.created_at order by c.created_at, c.code;
end $$;

revoke execute on function is_admin(), get_ballot(text), cast_votes(text,jsonb),
  generate_codes(int,text), get_results(), code_status() from public, anon, authenticated;
grant execute on function get_ballot(text), cast_votes(text,jsonb) to anon, authenticated;
grant execute on function is_admin(), generate_codes(int,text), get_results(), code_status() to authenticated;
