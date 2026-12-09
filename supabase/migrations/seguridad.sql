-- Migración aditiva de seguridad para Mi Salud. No elimina datos existentes.

create table if not exists public.consentimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('terminos_privacidad', 'datos_salud')),
  version text not null check (char_length(version) between 1 and 80),
  aceptado_en timestamptz not null default now(),
  unique (user_id, tipo, version)
);

alter table public.consentimientos enable row level security;
revoke all on public.consentimientos from public, anon;
grant select on public.consentimientos to authenticated;
grant all on public.consentimientos to service_role;

drop policy if exists consentimientos_select_propios on public.consentimientos;
create policy consentimientos_select_propios on public.consentimientos
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists consentimientos_insert_propios on public.consentimientos;

create or replace function public.registrar_consentimientos_alta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'consentimiento_terminos' = 'true'
     and new.raw_user_meta_data ->> 'consentimiento_salud' = 'true' then
    insert into public.consentimientos (user_id, tipo, version)
    values
      (new.id, 'terminos_privacidad', coalesce(new.raw_user_meta_data ->> 'version_terminos', 'borrador-2026-12')),
      (new.id, 'datos_salud', coalesce(new.raw_user_meta_data ->> 'version_datos', 'borrador-2026-12'))
    on conflict (user_id, tipo, version) do nothing;
  end if;
  return new;
end
$$;
revoke all on function public.registrar_consentimientos_alta() from public, anon, authenticated;
drop trigger if exists registrar_consentimientos_alta on auth.users;
create trigger registrar_consentimientos_alta
  after insert on auth.users
  for each row execute function public.registrar_consentimientos_alta();

create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  user_id uuid,
  evento text not null check (char_length(evento) between 1 and 100),
  ip inet,
  user_agent text check (char_length(coalesce(user_agent, '')) <= 500),
  fecha timestamptz not null default now()
);
create index if not exists auditoria_user_fecha_idx on public.auditoria (user_id, fecha desc);
alter table public.auditoria enable row level security;
revoke all on public.auditoria from public, anon, authenticated;
grant insert, select on public.auditoria to service_role;

create table if not exists public.cuenta_eliminacion_intentos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ip inet,
  creado_en timestamptz not null default now()
);
create index if not exists cuenta_eliminacion_intentos_user_time_idx
  on public.cuenta_eliminacion_intentos (user_id, creado_en desc);
alter table public.cuenta_eliminacion_intentos enable row level security;
revoke all on public.cuenta_eliminacion_intentos from public, anon, authenticated;
grant select, insert, delete on public.cuenta_eliminacion_intentos to service_role;

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']::text[]
where id = 'documentos';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_text_length_check') then
    alter table public.profiles add constraint profiles_text_length_check check (
      char_length(coalesce(alergias, '')) <= 2000
      and char_length(coalesce(condiciones, '')) <= 2000
      and char_length(coalesce(cirugias, '')) <= 2000
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'citas_text_length_check') then
    alter table public.citas add constraint citas_text_length_check check (
      char_length(coalesce(motivo, '')) <= 2000
      and char_length(coalesce(observaciones, '')) <= 2000
      and char_length(coalesce(resultados, '')) <= 2000
      and char_length(coalesce(indicaciones, '')) <= 2000
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'medicamentos_text_length_check') then
    alter table public.medicamentos add constraint medicamentos_text_length_check check (
      char_length(nombre) <= 200
      and char_length(coalesce(instrucciones, '')) <= 2000
      and char_length(coalesce(observaciones, '')) <= 2000
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mediciones_text_length_check') then
    alter table public.mediciones add constraint mediciones_text_length_check check (
      char_length(coalesce(sintomas, '')) <= 2000
      and char_length(coalesce(observaciones, '')) <= 2000
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mediciones_presion_rango_check') then
    alter table public.mediciones add constraint mediciones_presion_rango_check check (
      tipo <> 'presion'
      or (
        (sistolica is null or sistolica between 50 and 300)
        and (diastolica is null or diastolica between 30 and 200)
      )
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'eventos_text_length_check') then
    alter table public.eventos add constraint eventos_text_length_check check (
      char_length(titulo) <= 200 and char_length(coalesce(detalle, '')) <= 2000
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'notificaciones_text_length_check') then
    alter table public.notificaciones add constraint notificaciones_text_length_check check (
      char_length(titulo) <= 200 and char_length(coalesce(detalle, '')) <= 2000
    ) not valid;
  end if;
end
$$;

-- Estas funciones se invocan como triggers o como usuario autenticado; no son API pública.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.cargar_datos_ejemplo() from public, anon;
grant execute on function public.cargar_datos_ejemplo() to authenticated;
