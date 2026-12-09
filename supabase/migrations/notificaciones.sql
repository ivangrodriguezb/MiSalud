-- Preferencias y deduplicación para recordatorios Web Push y correo.

alter table public.preferencias
  add column if not exists push_habilitado boolean not null default false,
  add column if not exists correo_habilitado boolean not null default false,
  add column if not exists mostrar_detalles_notificacion boolean not null default false,
  add column if not exists anticipacion_minutos integer not null default 15,
  add column if not exists silencio_desde time not null default time '22:00',
  add column if not exists silencio_hasta time not null default time '07:00';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'preferencias_anticipacion_minutos_check') then
    alter table public.preferencias add constraint preferencias_anticipacion_minutos_check
      check (anticipacion_minutos in (0, 5, 15, 30, 60)) not valid;
  end if;
end
$$;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null check (char_length(endpoint) between 1 and 2048),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 200),
  user_agent text check (char_length(coalesce(user_agent, '')) <= 500),
  creada_en timestamptz not null default now(),
  ultimo_envio timestamptz,
  unique (endpoint)
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;

drop policy if exists push_subscriptions_select_propias on public.push_subscriptions;
drop policy if exists push_subscriptions_insert_propias on public.push_subscriptions;
drop policy if exists push_subscriptions_update_propias on public.push_subscriptions;
drop policy if exists push_subscriptions_delete_propias on public.push_subscriptions;
create policy push_subscriptions_select_propias on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy push_subscriptions_insert_propias on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy push_subscriptions_update_propias on public.push_subscriptions
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy push_subscriptions_delete_propias on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.recordatorios_enviados (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  perfil_id uuid not null references public.perfiles_familiares(id) on delete cascade,
  event_key text not null check (char_length(event_key) between 1 and 200),
  fecha_hora timestamptz not null,
  canal text not null check (canal in ('push', 'correo')),
  estado text not null default 'enviado' check (estado in ('enviando', 'enviado', 'fallido')),
  enviado_en timestamptz not null default now(),
  unique (user_id, event_key, fecha_hora, canal)
);

create index if not exists recordatorios_enviados_user_day_idx
  on public.recordatorios_enviados (user_id, enviado_en);
alter table public.recordatorios_enviados enable row level security;
revoke all on public.recordatorios_enviados from public, anon, authenticated;
grant select, insert, update, delete on public.recordatorios_enviados to service_role;

create or replace function public.reclamar_recordatorio(
  p_user_id uuid,
  p_perfil_id uuid,
  p_event_key text,
  p_fecha_hora timestamptz,
  p_canal text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_estado text;
  v_inicio_dia timestamptz;
  v_cantidad integer;
begin
  if p_user_id is null or p_perfil_id is null or p_event_key is null
     or p_canal not in ('push', 'correo') then
    return null;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 0));
  v_inicio_dia := date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota';
  select count(*) into v_cantidad
  from public.recordatorios_enviados
  where user_id = p_user_id
    and enviado_en >= v_inicio_dia
    and estado in ('enviando', 'enviado');
  if v_cantidad >= 10 then
    return null;
  end if;

  insert into public.recordatorios_enviados (user_id, perfil_id, event_key, fecha_hora, canal, estado)
  values (p_user_id, p_perfil_id, p_event_key, p_fecha_hora, p_canal, 'enviando')
  on conflict (user_id, event_key, fecha_hora, canal) do nothing
  returning id into v_id;
  if v_id is not null then
    return v_id;
  end if;

  select id, estado into v_id, v_estado
  from public.recordatorios_enviados
  where user_id = p_user_id and event_key = p_event_key
    and fecha_hora = p_fecha_hora and canal = p_canal
  for update;
  if v_estado = 'fallido' then
    update public.recordatorios_enviados
    set estado = 'enviando', enviado_en = now()
    where id = v_id and estado = 'fallido';
    return v_id;
  end if;
  if v_estado = 'enviando' and exists (
    select 1 from public.recordatorios_enviados
    where id = v_id and enviado_en < now() - interval '5 minutes'
  ) then
    update public.recordatorios_enviados
    set estado = 'enviando', enviado_en = now()
    where id = v_id and estado = 'enviando';
    return v_id;
  end if;
  return null;
end
$$;
revoke all on function public.reclamar_recordatorio(uuid, uuid, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.reclamar_recordatorio(uuid, uuid, text, timestamptz, text) to service_role;
