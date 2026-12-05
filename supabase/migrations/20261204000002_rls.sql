create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- anon tidak memiliki hak apa pun atas tabel; Viewer & Sender hanya lewat Edge Functions.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

do $$ declare t text; begin
  foreach t in array array['profiles','customers','invitation_templates','invitations','invitation_contents','invitation_versions','invitation_assets','invitation_settings','invitation_access_tokens','sender_sessions','rsvps','rate_limits'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  -- CRUD langsung oleh admin
  foreach t in array array['customers','invitation_templates','invitations','invitation_assets','invitation_settings','rsvps'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
  -- Baca saja; tulis lewat Edge Functions (validasi + versi)
  foreach t in array array['invitation_contents','invitation_versions'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy admin_read on public.%I for select to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- Hash token tidak dikirim ke browser
grant select (id, invitation_id, token_hint, label, expires_at, revoked_at, last_used_at, created_at) on public.invitation_access_tokens to authenticated;
create policy admin_read on public.invitation_access_tokens for select to authenticated using (public.is_admin());

grant select on public.profiles to authenticated;
create policy own_or_admin on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());

-- Status publikasi hanya boleh diubah server
revoke insert, update on public.invitations from authenticated;
grant update (title, slug, customer_id, event_type) on public.invitations to authenticated;
