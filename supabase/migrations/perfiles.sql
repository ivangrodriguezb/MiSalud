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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nombre, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(coalesce(new.email, ''), '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  insert into public.preferencias (user_id) values (new.id) on conflict do nothing;
  insert into public.integraciones_google (user_id) values (new.id) on conflict do nothing;
  insert into public.perfiles_familiares (user_id, nombre, parentesco, es_titular)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(coalesce(new.email, ''), '@', 1)),
    'Titular',
    true
  )
  on conflict (user_id) where es_titular do nothing;
  return new;
end
$$;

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
