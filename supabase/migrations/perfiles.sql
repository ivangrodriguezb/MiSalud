-- Asigna cada dato existente a un perfil titular sin borrar registros.

alter table public.perfiles_familiares
  add column if not exists es_titular boolean not null default false,
  add column if not exists grupo_sanguineo text,
  add column if not exists alergias text,
  add column if not exists condiciones text,
  add column if not exists cirugias text,
  add column if not exists contacto_emergencia text,
  add column if not exists autorizacion_datos_en timestamptz;

insert into public.perfiles_familiares (
  user_id, nombre, parentesco, fecha_nacimiento, grupo_sanguineo,
  alergias, condiciones, cirugias, contacto_emergencia, es_titular
)
select
  p.id, coalesce(nullif(p.nombre, ''), split_part(coalesce(p.email, ''), '@', 1)),
  'Titular', p.fecha_nacimiento, p.grupo_sanguineo, p.alergias, p.condiciones, p.cirugias,
  nullif(concat_ws(' · ', p.contacto_emergencia_nombre, p.contacto_emergencia_telefono), ''),
  true
from public.profiles p
where not exists (
  select 1 from public.perfiles_familiares f
  where f.user_id = p.id and f.es_titular
);

insert into public.perfiles_familiares (user_id, nombre, parentesco, es_titular)
select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'nombre', ''), split_part(u.email, '@', 1)), 'Titular', true
from auth.users u
where not exists (
  select 1 from public.perfiles_familiares f
  where f.user_id = u.id and f.es_titular
);

create unique index if not exists perfiles_familiares_un_titular_idx
  on public.perfiles_familiares (user_id) where es_titular;
create index if not exists perfiles_familiares_user_id_idx
  on public.perfiles_familiares (user_id, id);

alter table public.perfiles_familiares enable row level security;
alter table public.citas enable row level security;
alter table public.medicamentos enable row level security;
alter table public.tomas enable row level security;
alter table public.mediciones enable row level security;
alter table public.eventos enable row level security;
alter table public.notificaciones enable row level security;

drop policy if exists perfiles_familiares_propietario on public.perfiles_familiares;
drop policy if exists perfiles_familiares_select_propios on public.perfiles_familiares;
drop policy if exists perfiles_familiares_insert_propios on public.perfiles_familiares;
drop policy if exists perfiles_familiares_update_propios on public.perfiles_familiares;
drop policy if exists perfiles_familiares_delete_no_titular on public.perfiles_familiares;
create policy perfiles_familiares_select_propios on public.perfiles_familiares
  for select to authenticated using (user_id = (select auth.uid()));
create policy perfiles_familiares_insert_propios on public.perfiles_familiares
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy perfiles_familiares_update_propios on public.perfiles_familiares
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy perfiles_familiares_delete_no_titular on public.perfiles_familiares
  for delete to authenticated using (user_id = (select auth.uid()) and not es_titular);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfiles_familiares_autorizacion_check') then
    alter table public.perfiles_familiares add constraint perfiles_familiares_autorizacion_check
      check (es_titular or autorizacion_datos_en is not null) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'perfiles_familiares_text_length_check') then
    alter table public.perfiles_familiares add constraint perfiles_familiares_text_length_check check (
      char_length(nombre) between 1 and 120
      and char_length(coalesce(parentesco, '')) <= 80
      and char_length(coalesce(alergias, '')) <= 2000
      and char_length(coalesce(condiciones, '')) <= 2000
      and char_length(coalesce(cirugias, '')) <= 2000
      and char_length(coalesce(contacto_emergencia, '')) <= 300
      and char_length(coalesce(notas, '')) <= 2000
    ) not valid;
  end if;
end
$$;

alter table public.citas
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;
alter table public.medicamentos
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;
alter table public.tomas
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;
alter table public.mediciones
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;
alter table public.eventos
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;
alter table public.notificaciones
  add column if not exists perfil_id uuid references public.perfiles_familiares(id) on delete cascade;

update public.citas r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;
update public.medicamentos r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;
update public.tomas r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;
update public.mediciones r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;
update public.eventos r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;
update public.notificaciones r set perfil_id = f.id
from public.perfiles_familiares f
where r.perfil_id is null and f.user_id = r.user_id and f.es_titular;

alter table public.citas alter column perfil_id set not null;
alter table public.medicamentos alter column perfil_id set not null;
alter table public.tomas alter column perfil_id set not null;
alter table public.mediciones alter column perfil_id set not null;
alter table public.eventos alter column perfil_id set not null;
alter table public.notificaciones alter column perfil_id set not null;

create index if not exists citas_user_perfil_fecha_idx on public.citas (user_id, perfil_id, fecha);
create index if not exists medicamentos_user_perfil_fecha_idx on public.medicamentos (user_id, perfil_id, fecha_inicio);
create index if not exists tomas_user_perfil_fecha_idx on public.tomas (user_id, perfil_id, fecha);
create index if not exists mediciones_user_perfil_fecha_idx on public.mediciones (user_id, perfil_id, medido_en desc);
create index if not exists eventos_user_perfil_fecha_idx on public.eventos (user_id, perfil_id, fecha);
create index if not exists notificaciones_user_perfil_fecha_idx on public.notificaciones (user_id, perfil_id, programada_para desc);

drop policy if exists citas_propietario on public.citas;
create policy citas_propietario on public.citas for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = citas.perfil_id and f.user_id = (select auth.uid())
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = citas.perfil_id and f.user_id = (select auth.uid())
  ));

drop policy if exists medicamentos_propietario on public.medicamentos;
create policy medicamentos_propietario on public.medicamentos for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = medicamentos.perfil_id and f.user_id = (select auth.uid())
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = medicamentos.perfil_id and f.user_id = (select auth.uid())
  ));

drop policy if exists tomas_propietario on public.tomas;
create policy tomas_propietario on public.tomas for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = tomas.perfil_id and f.user_id = (select auth.uid())
  ) and exists (
    select 1 from public.medicamentos m
    where m.id = tomas.medicamento_id and m.user_id = (select auth.uid()) and m.perfil_id = tomas.perfil_id
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = tomas.perfil_id and f.user_id = (select auth.uid())
  ) and exists (
    select 1 from public.medicamentos m
    where m.id = tomas.medicamento_id and m.user_id = (select auth.uid()) and m.perfil_id = tomas.perfil_id
  ));

drop policy if exists mediciones_propietario on public.mediciones;
create policy mediciones_propietario on public.mediciones for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = mediciones.perfil_id and f.user_id = (select auth.uid())
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = mediciones.perfil_id and f.user_id = (select auth.uid())
  ));

drop policy if exists eventos_propietario on public.eventos;
create policy eventos_propietario on public.eventos for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = eventos.perfil_id and f.user_id = (select auth.uid())
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = eventos.perfil_id and f.user_id = (select auth.uid())
  ));

drop policy if exists notificaciones_propietario on public.notificaciones;
create policy notificaciones_propietario on public.notificaciones for all to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = notificaciones.perfil_id and f.user_id = (select auth.uid())
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.perfiles_familiares f
    where f.id = notificaciones.perfil_id and f.user_id = (select auth.uid())
  ));

drop function if exists public.cargar_datos_ejemplo();
create or replace function public.cargar_datos_ejemplo(p_perfil_id uuid default null)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  perfil uuid;
  med uuid;
  hoy date := current_date;
begin
  if uid is null then raise exception 'Sin sesión'; end if;
  select f.id into perfil
  from public.perfiles_familiares f
  where f.user_id = uid
    and f.id = coalesce(p_perfil_id, (
      select titular.id from public.perfiles_familiares titular
      where titular.user_id = uid and titular.es_titular
    ));
  if perfil is null then raise exception 'Perfil no válido'; end if;
  if exists (select 1 from public.citas where user_id = uid and perfil_id = perfil) then return; end if;

  update public.perfiles_familiares set
    fecha_nacimiento = coalesce(fecha_nacimiento, date '1964-03-14'),
    grupo_sanguineo = coalesce(grupo_sanguineo, 'O+'),
    contacto_emergencia = coalesce(contacto_emergencia, 'Ana Martín · +57 300 000 0126'),
    alergias = coalesce(alergias, 'Penicilina · antecedentes familiares registrados'),
    condiciones = coalesce(condiciones, 'Hipertensión registrada')
  where id = perfil and user_id = uid;

  insert into public.citas (user_id, perfil_id, medico, especialidad, institucion, direccion, fecha, hora, motivo, estado) values
   (uid,perfil,'Dra. Lucía Ramos','Cardiología','Hospital Central','Av. Salud 10', hoy,'16:30','Control de cardiología','confirmada'),
   (uid,perfil,'Dr. Pablo Navas','Oftalmología','Clínica Alameda','Calle Alameda 5', hoy+8,'09:00','Revisión oftalmológica','programada'),
   (uid,perfil,'Dr. Mateo Pérez','Medicina general','Centro de Salud Norte','Calle Norte 3', hoy-19,'11:00','Revisión general','realizada'),
   (uid,perfil,'Fisioterapia Activa','Fisioterapia',null,null, hoy-27,'10:30','Control de fisioterapia','cancelada');

  insert into public.medicamentos (user_id, perfil_id, nombre, dosis, unidad, frecuencia, horarios, fecha_inicio, medico, cantidad, instrucciones)
  values (uid,perfil,'Medicamento de ejemplo',50,'mg','Diaria · 2 dosis','{08:00,20:00}', hoy-60,'Dra. Lucía Ramos',18,'Seguir indicación médica')
  returning id into med;

  insert into public.tomas (user_id, perfil_id, medicamento_id, fecha, hora, estado, registrada_en)
  values (uid, perfil, med, hoy, '08:00', 'tomada', now());

  insert into public.mediciones (user_id, perfil_id, tipo, sistolica, diastolica, medido_en) values
   (uid,perfil,'presion',130,84, (hoy-13)::timestamp + time '09:05'),
   (uid,perfil,'presion',128,82, (hoy-10)::timestamp + time '09:00'),
   (uid,perfil,'presion',127,83, (hoy-4)::timestamp + time '08:55'),
   (uid,perfil,'presion',124,80, (hoy-1)::timestamp + time '09:10');
  insert into public.mediciones (user_id, perfil_id, tipo, valor, unidad, medido_en) values
   (uid,perfil,'glucosa',94,'mg/dL',(hoy-2)::timestamp + time '08:00'),
   (uid,perfil,'peso',67.4,'kg',(hoy-2)::timestamp + time '07:30'),
   (uid,perfil,'saturacion',98,'%',(hoy-3)::timestamp + time '10:00');

  insert into public.eventos (user_id, perfil_id, titulo, detalle, tipo, fecha, hora) values
   (uid,perfil,'Preparar resultados','Recordatorio personal','Recordatorio', hoy,'18:00'),
   (uid,perfil,'Examen de laboratorio','Análisis de sangre','Examen', hoy+3,'08:00'),
   (uid,perfil,'Control de tensión','Seguimiento mensual','Control', hoy+14,'09:00');

  insert into public.notificaciones (user_id, perfil_id, titulo, detalle, enlace, leida, programada_para) values
   (uid,perfil,'Es hora de tu recordatorio en Mi Salud',null,'/medicamentos',false, now()),
   (uid,perfil,'Tienes un recordatorio próximo en Mi Salud',null,'/citas',true, now() - interval '1 hour');
end
$$;
revoke all on function public.cargar_datos_ejemplo(uuid) from public, anon;
grant execute on function public.cargar_datos_ejemplo(uuid) to authenticated;
