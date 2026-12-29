begin;

create schema if not exists mazu_private;

revoke all on schema mazu_private
from public, anon, authenticated;

grant usage on schema mazu_private
to authenticated;

create function mazu_private.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if new.id is distinct from (select auth.uid()) then
        raise exception 'Profile identity must match the signed-in user';
      end if;

      if coalesce(new.role::text, 'customer') <> 'customer' then
        raise exception 'Profile role is managed by the restaurant';
      end if;
    elsif new.id is distinct from old.id
       or new.role is distinct from old.role then
      raise exception 'Profile identity and role are managed by the restaurant';
    end if;
  end if;

  return new;
end;
$$;

create trigger mazu_guard_profile_role
before insert or update on public.profiles
for each row
execute function mazu_private.guard_profile_role();

create function mazu_private.is_event_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role::text = 'admin'
  );
$$;

revoke all on function mazu_private.is_event_admin()
from public, anon, authenticated;

grant execute on function mazu_private.is_event_admin()
to authenticated;

create table public.restaurant_events (
  id uuid primary key default gen_random_uuid(),

  slug text not null unique
    check (
      char_length(slug) <= 100
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    ),

  event_date date not null,

  start_time time without time zone,

  title_bg text not null
    check (char_length(btrim(title_bg)) between 1 and 120),

  title_en text not null
    check (char_length(btrim(title_en)) between 1 and 120),

  label_bg text not null
    check (char_length(btrim(label_bg)) between 1 and 60),

  label_en text not null
    check (char_length(btrim(label_en)) between 1 and 60),

  image_url text not null
    check (
      char_length(image_url) <= 1000
      and image_url ~* '^https://res[.]cloudinary[.]com/(dznyfk4z6|mxjelcos)/image/upload/v[0-9]+/[A-Za-z0-9_./%-]+[.](jpg|jpeg|png|webp|avif|heic|heif)$'
    ),

  image_position text not null default 'default'
    check (image_position in ('default', 'kris')),

  published boolean not null default false,

  reservations_enabled boolean not null default false,

  archived boolean not null default false,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  check (
    not archived
    or (not published and not reservations_enabled)
  )
);

alter table public.restaurant_events
enable row level security;

revoke all on public.restaurant_events
from anon, authenticated;

grant select on public.restaurant_events
to anon, authenticated;

grant insert, update on public.restaurant_events
to authenticated;

create policy mazu_events_public_read
on public.restaurant_events
for select
to anon, authenticated
using (
  published
  and not archived
  and event_date >=
    (now() at time zone 'Europe/Sofia')::date
);

create policy mazu_events_admin_read
on public.restaurant_events
for select
to authenticated
using (
  (select mazu_private.is_event_admin())
);

create policy mazu_events_admin_insert
on public.restaurant_events
for insert
to authenticated
with check (
  (select mazu_private.is_event_admin())
);

create policy mazu_events_admin_update
on public.restaurant_events
for update
to authenticated
using (
  (select mazu_private.is_event_admin())
)
with check (
  (select mazu_private.is_event_admin())
);

create index mazu_events_public_date_idx
on public.restaurant_events(event_date, start_time)
where published and not archived;

alter table public.reservations
add column event_id uuid
references public.restaurant_events(id)
on delete restrict;

create index mazu_reservations_event_id_idx
on public.reservations(event_id);

insert into public.restaurant_events (
  slug,
  event_date,
  title_bg,
  title_en,
  label_bg,
  label_en,
  image_url,
  image_position,
  published,
  reservations_enabled
)
values
(
  'kris-siyana',
  '2026-12-10',
  'Крис и Сияна',
  'Kris & Siyana',
  'Музика на живо',
  'Live music',
  'https://res.cloudinary.com/dznyfk4z6/image/upload/v1795178275/1778273826853817_wftys1.jpg',
  'kris',
  true,
  true
),
(
  'aris-zarimis',
  '2026-12-18',
  'Арис Заримис',
  'Aris Zarimis',
  'Музика на живо',
  'Live music',
  'https://res.cloudinary.com/dznyfk4z6/image/upload/v1795177646/469755063_122197107638165889_6318541981461741598_n_nnsj5x.webp',
  'default',
  true,
  true
),
(
  'new-years-eve',
  '2026-12-31',
  'Новогодишна вечер',
  'New Year''s Eve',
  'Специална вечер',
  'Special evening',
  'https://res.cloudinary.com/dznyfk4z6/image/upload/v1795178955/ca02825e-0b07-4194-9e89-3df6445c6dbf_mh5b1t.png',
  'default',
  true,
  true
);

update public.reservations r
set event_id = e.id
from public.restaurant_events e
where r.event_id is null
  and r.reservation_date = e.event_date
  and (
    split_part(coalesce(r.note, ''), E'\n', 1) =
      'Събитие / Event: ' || e.title_bg || ' / ' || e.title_en
    or (
      split_part(coalesce(r.note, ''), E'\n', 1)
        in ('ГРУПОВО ЗАПИТВАНЕ', 'GROUP ENQUIRY')
      and split_part(coalesce(r.note, ''), E'\n', 2) =
        'Събитие / Event: ' || e.title_bg || ' / ' || e.title_en
    )
  );

create function mazu_private.guard_event_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    raise exception 'Event slug cannot be changed';
  end if;

  if new.event_date is distinct from old.event_date
     and exists (
       select 1
       from public.reservations
       where event_id = old.id
     )
  then
    raise exception 'Event date cannot be changed after reservations exist';
  end if;

  new.updated_at := now();

  return new;
end;
$$;

create trigger mazu_guard_event_update
before update on public.restaurant_events
for each row
execute function mazu_private.guard_event_update();

create function mazu_private.validate_event_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_event public.restaurant_events%rowtype;
begin
  if tg_op = 'UPDATE' then
    if new.event_id is not distinct from old.event_id
       and new.reservation_date is not distinct from old.reservation_date
    then
      return new;
    end if;
  end if;

  if new.event_id is null then
    return new;
  end if;

  select *
  into selected_event
  from public.restaurant_events
  where id = new.event_id
  for share;

  if not found
     or not selected_event.published
     or selected_event.archived
     or not selected_event.reservations_enabled
     or selected_event.event_date <
       (now() at time zone 'Europe/Sofia')::date
     or new.reservation_date is distinct from selected_event.event_date
  then
    raise exception 'Event reservations are not available'
    using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger mazu_validate_event_reservation
before insert or update of event_id, reservation_date
on public.reservations
for each row
execute function mazu_private.validate_event_reservation();

revoke all on function mazu_private.guard_profile_role()
from public, anon, authenticated;

revoke all on function mazu_private.guard_event_update()
from public, anon, authenticated;

revoke all on function mazu_private.validate_event_reservation()
from public, anon, authenticated;

commit;