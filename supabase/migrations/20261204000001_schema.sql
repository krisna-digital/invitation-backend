create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone text, email text, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitation_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  event_type text not null default 'pernikahan',
  thumbnail_url text,
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  is_active boolean not null default true,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  template_id uuid references public.invitation_templates(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 1 and 160),
  event_type text not null default 'pernikahan',
  status text not null default 'draft' check (status in ('draft','published','unpublished')),
  published_version_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitation_contents (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete cascade,
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitation_versions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  version integer not null,
  config jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (invitation_id, version)
);
alter table public.invitations add constraint invitations_published_version_fk
  foreign key (published_version_id) references public.invitation_versions(id) on delete set null;
create table public.invitation_assets (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations(id) on delete cascade,
  template_id uuid references public.invitation_templates(id) on delete set null,
  kind text not null check (kind in ('image','video','audio','ornament','thumbnail','background')),
  path text not null unique,
  url text not null,
  name text not null,
  mime text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitation_settings (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete cascade,
  rsvp_enabled boolean not null default false,
  share_message text not null default E'Kepada Yth. {tamu},\n\nKami mengundang Anda pada acara {judul}.\n{link}\n\nTerima kasih.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invitation_access_tokens (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  token_hash text not null unique,
  token_hint text not null,
  label text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.sender_sessions (
  id uuid primary key default gen_random_uuid(),
  access_token_id uuid not null references public.invitation_access_tokens(id) on delete cascade,
  session_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  attending boolean not null,
  guests integer not null default 1 check (guests between 0 and 20),
  message text check (char_length(message) <= 500),
  created_at timestamptz not null default now()
);
create table public.rate_limits (
  bucket text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

create index on public.invitations (customer_id);
create index on public.invitations (template_id);
create index on public.invitations (status);
create index on public.invitation_versions (invitation_id, version desc);
create index on public.invitation_assets (invitation_id);
create index on public.invitation_assets (template_id);
create index on public.invitation_access_tokens (invitation_id);
create index on public.sender_sessions (access_token_id);
create index on public.sender_sessions (expires_at);
create index on public.rsvps (invitation_id, created_at desc);

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','customers','invitation_templates','invitations','invitation_contents','invitation_assets','invitation_settings','invitation_access_tokens'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
