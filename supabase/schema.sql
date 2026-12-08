-- =====================================================================
-- MI SALUD · Esquema para Supabase (PostgreSQL)
-- Pégalo completo en: Supabase → SQL Editor → New query → Run
-- Es idempotente: puedes ejecutarlo más de una vez.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Utilidad: updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- PERFIL (1 por usuario autenticado) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  email text,
  fecha_nacimiento date,
  grupo_sanguineo text,
  contacto_emergencia_nombre text,
  contacto_emergencia_telefono text,
  alergias text,
  condiciones text,
  cirugias text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- PERFILES FAMILIARES ----------
create table if not exists public.perfiles_familiares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  parentesco text,
  fecha_nacimiento date,
  notas text,
  created_at timestamptz not null default now()
);

-- ---------- CITAS ----------
create table if not exists public.citas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  medico text not null,
  especialidad text,
  institucion text,
  direccion text,
  fecha date not null,
  hora time not null,
  motivo text,
  observaciones text,
  estado text not null default 'programada'
    check (estado in ('programada','confirmada','realizada','cancelada')),
  recordatorio text not null default '1 día antes',
  resultados text,
  indicaciones text,
  documento_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists citas_user_fecha_idx on public.citas(user_id, fecha);
drop trigger if exists citas_updated on public.citas;
create trigger citas_updated before update on public.citas
  for each row execute function public.set_updated_at();

-- ---------- MEDICAMENTOS ----------
create table if not exists public.medicamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  dosis numeric,
  unidad text not null default 'mg',
  frecuencia text not null default 'Diaria',
  horarios text[] not null default '{}',          -- ej. {'08:00','20:00'}
  fecha_inicio date not null default current_date,
  fecha_fin date,                                  -- null = permanente
  medico text,
  cantidad integer,
  instrucciones text,
  observaciones text,
  recordatorio text not null default 'En el momento',
  foto_path text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists medicamentos_user_idx on public.medicamentos(user_id);
drop trigger if exists medicamentos_updated on public.medicamentos;
create trigger medicamentos_updated before update on public.medicamentos
  for each row execute function public.set_updated_at();

-- ---------- TOMAS (registro de cada dosis) ----------
create table if not exists public.tomas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  medicamento_id uuid not null references public.medicamentos(id) on delete cascade,
  fecha date not null,
  hora time not null,
  estado text not null default 'pendiente'
    check (estado in ('pendiente','tomada','omitida')),
  motivo_omision text,
  registrada_en timestamptz,
  unique (medicamento_id, fecha, hora)
);
create index if not exists tomas_user_fecha_idx on public.tomas(user_id, fecha);

-- ---------- MEDICIONES ----------
create table if not exists public.mediciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null
    check (tipo in ('presion','glucosa','peso','saturacion','temperatura','pulso')),
  sistolica integer,
  diastolica integer,
  valor numeric,
  unidad text,
  medido_en timestamptz not null default now(),
  sintomas text,
  observaciones text,
  created_at timestamptz not null default now()
);
create index if not exists mediciones_user_tipo_idx on public.mediciones(user_id, tipo, medido_en desc);

-- ---------- EVENTOS (exámenes, controles, recordatorios) ----------
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  detalle text,
  tipo text not null default 'Recordatorio'
    check (tipo in ('Examen','Control','Tratamiento','Recordatorio')),
  fecha date not null,
  hora time,
  created_at timestamptz not null default now()
);
create index if not exists eventos_user_fecha_idx on public.eventos(user_id, fecha);

-- ---------- NOTIFICACIONES ----------
create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  detalle text,
  enlace text,
  leida boolean not null default false,
  programada_para timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists notificaciones_user_idx on public.notificaciones(user_id, programada_para desc);

-- ---------- PREFERENCIAS ----------
create table if not exists public.preferencias (
  user_id uuid primary key references auth.users(id) on delete cascade,
  anticipacion text not null default '30 minutos antes',
  texto_grande boolean not null default false,
  alto_contraste boolean not null default false,
  reducir_movimiento boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------- INTEGRACIÓN GOOGLE CALENDAR (demo) ----------
create table if not exists public.integraciones_google (
  user_id uuid primary key references auth.users(id) on delete cascade,
  conectada boolean not null default false,
  email text,
  conectada_en timestamptz
);

-- =====================================================================
-- ROW LEVEL SECURITY: cada usuario solo ve y modifica sus propios datos
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'perfiles_familiares','citas','medicamentos','tomas','mediciones',
    'eventos','notificaciones','preferencias','integraciones_google'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%1$s_propietario" on public.%1$I', t);
    execute format(
      'create policy "%1$s_propietario" on public.%1$I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
drop policy if exists "profiles_propietario" on public.profiles;
create policy "profiles_propietario" on public.profiles for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- =====================================================================
-- ALTA AUTOMÁTICA: al registrarse un usuario se crea su perfil y preferencias
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nombre, email)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)),
          new.email)
  on conflict (id) do nothing;
  insert into public.preferencias (user_id) values (new.id) on conflict do nothing;
  insert into public.integraciones_google (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuarios que ya existían antes de ejecutar este script
insert into public.profiles (id, nombre, email)
  select id, split_part(email,'@',1), email from auth.users
  on conflict (id) do nothing;
insert into public.preferencias (user_id) select id from auth.users on conflict do nothing;
insert into public.integraciones_google (user_id) select id from auth.users on conflict do nothing;

-- =====================================================================
-- STORAGE: bucket privado "documentos" (órdenes médicas, fotos de medicamentos)
-- Ruta de cada archivo: <user_id>/<archivo>
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('documentos','documentos', false)
on conflict (id) do nothing;

drop policy if exists "documentos_select" on storage.objects;
drop policy if exists "documentos_insert" on storage.objects;
drop policy if exists "documentos_update" on storage.objects;
drop policy if exists "documentos_delete" on storage.objects;

create policy "documentos_select" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos_update" on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- =====================================================================
-- DATOS DE EJEMPLO (se cargan con el botón "Cargar datos de ejemplo" de la app)
-- Usa el usuario autenticado; no se puede ejecutar para otro usuario.
-- =====================================================================
create or replace function public.cargar_datos_ejemplo()
returns void language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  med uuid;
  hoy date := current_date;
begin
  if uid is null then raise exception 'Sin sesión'; end if;
  if exists (select 1 from public.citas where user_id = uid) then return; end if;

  update public.profiles set
    nombre = case when nombre = '' or nombre = split_part(coalesce(email,''),'@',1) then 'Elena Martín' else nombre end,
    fecha_nacimiento = coalesce(fecha_nacimiento, date '1964-03-14'),
    grupo_sanguineo = coalesce(grupo_sanguineo, 'O+'),
    contacto_emergencia_nombre = coalesce(contacto_emergencia_nombre, 'Ana Martín'),
    contacto_emergencia_telefono = coalesce(contacto_emergencia_telefono, '+34 600 000 126'),
    alergias = coalesce(alergias, 'Penicilina · antecedentes familiares registrados'),
    condiciones = coalesce(condiciones, 'Hipertensión registrada'),
    cirugias = coalesce(cirugias, 'Apendicectomía, 2016')
  where id = uid;

  insert into public.citas (user_id, medico, especialidad, institucion, direccion, fecha, hora, motivo, estado) values
   (uid,'Dra. Lucía Ramos','Cardiología','Hospital Central','Av. Salud 10', hoy,'16:30','Control de cardiología','confirmada'),
   (uid,'Dr. Pablo Navas','Oftalmología','Clínica Alameda','Calle Alameda 5', hoy+8,'09:00','Revisión oftalmológica','programada'),
   (uid,'Dr. Mateo Pérez','Medicina general','Centro de Salud Norte','Calle Norte 3', hoy-19,'11:00','Revisión general','realizada'),
   (uid,'Fisioterapia Activa','Fisioterapia',null,null, hoy-27,'10:30','Control de fisioterapia','cancelada');

  insert into public.medicamentos (user_id, nombre, dosis, unidad, frecuencia, horarios, fecha_inicio, medico, cantidad, instrucciones)
  values (uid,'Losartán',50,'mg','Diaria · 2 dosis','{08:00,20:00}', hoy-60,'Dra. Lucía Ramos',18,'Seguir indicación médica')
  returning id into med;

  insert into public.tomas (user_id, medicamento_id, fecha, hora, estado, registrada_en)
  values (uid, med, hoy, '08:00', 'tomada', now());

  insert into public.mediciones (user_id, tipo, sistolica, diastolica, medido_en) values
   (uid,'presion',130,84, (hoy-13)::timestamp + time '09:05'),
   (uid,'presion',128,82, (hoy-10)::timestamp + time '09:00'),
   (uid,'presion',127,83, (hoy-4)::timestamp  + time '08:55'),
   (uid,'presion',124,80, (hoy-1)::timestamp  + time '09:10');
  insert into public.mediciones (user_id, tipo, valor, unidad, medido_en) values
   (uid,'glucosa',94,'mg/dL',(hoy-2)::timestamp + time '08:00'),
   (uid,'peso',67.4,'kg',(hoy-2)::timestamp + time '07:30'),
   (uid,'saturacion',98,'%',(hoy-3)::timestamp + time '10:00');

  insert into public.eventos (user_id, titulo, detalle, tipo, fecha, hora) values
   (uid,'Preparar resultados','Recordatorio personal','Recordatorio', hoy,'18:00'),
   (uid,'Examen de laboratorio','Análisis de sangre','Examen', hoy+3,'08:00'),
   (uid,'Control de tensión','Seguimiento mensual','Control', hoy+14,'09:00');

  insert into public.notificaciones (user_id, titulo, detalle, enlace, leida, programada_para) values
   (uid,'Es hora de tu medicamento','20:00 · Losartán 50 mg','/medicamentos',false, now()),
   (uid,'Tu cita de cardiología','16:00 · recordatorio 30 min antes','/citas',true, now() - interval '1 hour'),
   (uid,'Preparar resultados','18:00 · pendiente de revisión','/historial',true, now() - interval '2 hours');
end $$;

grant execute on function public.cargar_datos_ejemplo() to authenticated;
