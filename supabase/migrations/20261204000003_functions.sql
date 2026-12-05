-- Operasi atomik; hanya dipanggil Edge Functions (service_role).
create function public.create_invitation(p_customer uuid, p_template uuid, p_slug text, p_title text, p_event text, p_id uuid, p_config jsonb)
returns uuid language plpgsql set search_path = '' as $$
begin
  insert into public.invitations (id, customer_id, template_id, slug, title, event_type) values (p_id, p_customer, p_template, p_slug, p_title, p_event);
  insert into public.invitation_contents (invitation_id, config) values (p_id, p_config);
  insert into public.invitation_settings (invitation_id, rsvp_enabled)
    values (p_id, coalesce(jsonb_path_exists(p_config, '$.sections[*] ? (@.type == "rsvp" && @.visible == true)'), false));
  return p_id;
end $$;

create function public.publish_invitation(p_id uuid, p_user uuid)
returns integer language plpgsql set search_path = '' as $$
declare v_config jsonb; v_no integer; v_id uuid;
begin
  perform 1 from public.invitations where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select config into v_config from public.invitation_contents where invitation_id = p_id;
  select coalesce(max(version), 0) + 1 into v_no from public.invitation_versions where invitation_id = p_id;
  insert into public.invitation_versions (invitation_id, version, config, created_by) values (p_id, v_no, v_config, p_user) returning id into v_id;
  update public.invitations set status = 'published', published_version_id = v_id, published_at = now() where id = p_id;
  update public.invitation_settings set rsvp_enabled = coalesce(jsonb_path_exists(v_config, '$.sections[*] ? (@.type == "rsvp" && @.visible == true)'), false) where invitation_id = p_id;
  return v_no;
end $$;

create function public.hit_rate_limit(p_bucket text, p_max integer, p_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare n integer;
begin
  insert into public.rate_limits as r (bucket, window_start, hits) values (p_bucket, now(), 1)
  on conflict (bucket) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits into n;
  return n <= p_max;
end $$;

revoke all on function public.create_invitation(uuid,uuid,text,text,text,uuid,jsonb), public.publish_invitation(uuid,uuid), public.hit_rate_limit(text,integer,integer) from public, anon, authenticated;
grant execute on function public.create_invitation(uuid,uuid,text,text,text,uuid,jsonb), public.publish_invitation(uuid,uuid), public.hit_rate_limit(text,integer,integer) to service_role;
