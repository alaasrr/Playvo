-- PLAYVO: tables, security rules and image storage. Run this file FIRST.

-- 1. TABLES ---------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  color text not null default 'blue' check (color in ('yellow', 'blue', 'green', 'orange')),
  image_url text,
  title_ar text not null, title_en text not null,
  short_ar text not null default '', short_en text not null default '',
  intro_ar text not null default '', intro_en text not null default '',
  sort int not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image_url text,
  title_ar text not null, title_en text not null,
  desc_ar text not null default '', desc_en text not null default '',
  sort int not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);
create index services_category_idx on public.services (category_id, sort);

-- One table for service photos (service_id is set) and the public gallery (in_gallery = true).
create table public.images (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references public.services (id) on delete cascade,
  in_gallery boolean not null default false,
  url text not null,
  alt_ar text not null default '', alt_en text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index images_service_idx on public.images (service_id, sort);

create table public.site_content (
  key text primary key,
  value_ar text not null default '',
  value_en text not null default '',
  updated_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  submission_id uuid not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (phone ~ '^\+[0-9]{7,15}$'),
  email text not null check (char_length(email) <= 200),
  category_id uuid references public.categories (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  -- Copies of the names, so old bookings stay readable if a service is renamed or deleted.
  category_ar text not null, category_en text not null,
  service_ar text not null, service_en text not null,
  event_date date not null,
  location text not null check (char_length(location) between 2 and 300),
  participants int not null check (participants between 1 and 100000),
  contact_method text not null check (contact_method in ('whatsapp', 'phone', 'email')),
  notes text not null default '' check (char_length(notes) <= 2000),
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'completed')),
  internal_notes text not null default '',
  email_status text not null default 'pending',
  whatsapp_status text not null default 'pending',
  ip_hash text,
  created_at timestamptz not null default now()
);
create index bookings_created_idx on public.bookings (created_at desc);
create index bookings_phone_idx on public.bookings (phone, created_at desc);
create index bookings_ip_idx on public.bookings (ip_hash, created_at desc);

-- 2. WHO IS AN ADMIN ------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- Used once from the Supabase SQL Editor:  select public.make_admin('you@example.com');
create function public.make_admin(admin_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(trim(admin_email));
  if uid is null then
    raise exception 'No user with this email. Create it first in Authentication > Users.';
  end if;
  insert into public.admins (user_id, email) values (uid, lower(trim(admin_email))) on conflict do nothing;
  return 'Done. ' || admin_email || ' is now an admin.';
end $$;

-- 3. SAVING A BOOKING (only the website server can call this) ---------------

create function public.create_booking(
  p_submission_id uuid, p_full_name text, p_phone text, p_email text, p_service_id uuid,
  p_event_date date, p_location text, p_participants int, p_contact_method text,
  p_notes text, p_lang text, p_ip_hash text
) returns table (booking_id uuid, booking_reference text, is_new boolean)
language plpgsql security definer set search_path = '' as $$
declare s record; b record; ref text;
begin
  -- One at a time per phone number, so two fast clicks cannot both be saved.
  perform pg_advisory_xact_lock(hashtext(p_phone));

  select id, reference into b from public.bookings where submission_id = p_submission_id;
  if found then return query select b.id, b.reference, false; return; end if;

  select sv.id, sv.title_ar, sv.title_en, c.id as cid, c.title_ar as car, c.title_en as cen into s
  from public.services sv join public.categories c on c.id = sv.category_id
  where sv.id = p_service_id and sv.visible and c.visible;
  if not found then raise exception 'service_not_found'; end if;

  -- Same person, service and date again within 10 minutes is a repeat, not a new booking.
  select id, reference into b from public.bookings
  where phone = p_phone and lower(email) = lower(p_email) and service_id = p_service_id
    and event_date = p_event_date and created_at > now() - interval '10 minutes'
  limit 1;
  if found then return query select b.id, b.reference, false; return; end if;

  if (select count(*) from public.bookings where phone = p_phone and created_at > now() - interval '1 hour') >= 5
  or (p_ip_hash is not null and
      (select count(*) from public.bookings where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 10)
  then raise exception 'too_many_requests'; end if;

  loop
    ref := 'PV-' || to_char(now(), 'YYMM') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.bookings where reference = ref);
  end loop;

  insert into public.bookings (reference, submission_id, full_name, phone, email, category_id, service_id,
    category_ar, category_en, service_ar, service_en, event_date, location, participants, contact_method, notes, lang, ip_hash)
  values (ref, p_submission_id, p_full_name, p_phone, p_email, s.cid, s.id,
    s.car, s.cen, s.title_ar, s.title_en, p_event_date, p_location, p_participants, p_contact_method, p_notes, p_lang, p_ip_hash)
  returning id, reference into b;
  return query select b.id, b.reference, true;
end $$;

revoke execute on function public.make_admin(text) from public, anon, authenticated;
revoke execute on function public.create_booking(uuid, text, text, text, uuid, date, text, int, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_booking(uuid, text, text, text, uuid, date, text, int, text, text, text, text) to service_role;
grant execute on function public.is_admin() to anon, authenticated;

-- 4. ROW LEVEL SECURITY -----------------------------------------------------

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.services enable row level security;
alter table public.images enable row level security;
alter table public.site_content enable row level security;
alter table public.bookings enable row level security;

revoke all on public.admins, public.categories, public.services, public.images, public.site_content, public.bookings from anon, authenticated;
grant select on public.categories, public.services, public.images, public.site_content to anon, authenticated;
grant insert, update, delete on public.categories, public.services, public.images, public.site_content to authenticated;
grant select on public.admins to authenticated;
grant select, delete on public.bookings to authenticated;
grant update (status, internal_notes) on public.bookings to authenticated;
grant all on public.admins, public.categories, public.services, public.images, public.site_content, public.bookings to service_role;

create policy "admin sees own row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

create policy "public reads visible categories" on public.categories for select to anon, authenticated using (visible or (select public.is_admin()));
create policy "admin adds categories" on public.categories for insert to authenticated with check ((select public.is_admin()));
create policy "admin edits categories" on public.categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin deletes categories" on public.categories for delete to authenticated using ((select public.is_admin()));

create policy "public reads visible services" on public.services for select to anon, authenticated using (visible or (select public.is_admin()));
create policy "admin adds services" on public.services for insert to authenticated with check ((select public.is_admin()));
create policy "admin edits services" on public.services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin deletes services" on public.services for delete to authenticated using ((select public.is_admin()));

create policy "public reads images" on public.images for select to anon, authenticated using (true);
create policy "admin adds images" on public.images for insert to authenticated with check ((select public.is_admin()));
create policy "admin edits images" on public.images for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin deletes images" on public.images for delete to authenticated using ((select public.is_admin()));

create policy "public reads content" on public.site_content for select to anon, authenticated using (true);
create policy "admin adds content" on public.site_content for insert to authenticated with check ((select public.is_admin()));
create policy "admin edits content" on public.site_content for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin deletes content" on public.site_content for delete to authenticated using ((select public.is_admin()));

-- Visitors have no access at all to bookings. There is deliberately no insert policy.
create policy "admin reads bookings" on public.bookings for select to authenticated using ((select public.is_admin()));
create policy "admin edits bookings" on public.bookings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin deletes bookings" on public.bookings for delete to authenticated using ((select public.is_admin()));

-- 5. IMAGE STORAGE ------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "admin sees media" on storage.objects for select to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "admin uploads media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "admin updates media" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "admin deletes media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
