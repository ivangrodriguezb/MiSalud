-- Prueba manual de RLS. Sustituye ambos UUID por dos usuarios de prueba existentes.
-- Ejecútala después de schema.sql y migrations/perfiles.sql como postgres en el SQL Editor.
-- Todo se revierte al final; no uses cuentas con datos reales.

begin;

do $$
declare
  usuario_a uuid := '11111111-1111-4111-8111-111111111111';
  usuario_b uuid := '22222222-2222-4222-8222-222222222222';
begin
  if usuario_a = usuario_b then raise exception 'Los usuarios de prueba deben ser distintos'; end if;
  if not exists (select 1 from auth.users where id = usuario_a)
     or not exists (select 1 from auth.users where id = usuario_b) then
    raise exception 'Reemplaza los UUID por dos usuarios de prueba existentes en auth.users';
  end if;
  if not exists (select 1 from public.perfiles_familiares where user_id = usuario_a and es_titular)
     or not exists (select 1 from public.perfiles_familiares where user_id = usuario_b and es_titular) then
    raise exception 'Aplica primero la migración perfiles.sql para crear los perfiles titulares';
  end if;

  insert into public.citas (user_id, perfil_id, medico, fecha, hora, motivo)
  select usuario_a, id, 'Prueba RLS', current_date, time '08:00', 'RLS_TEST_A'
  from public.perfiles_familiares where user_id = usuario_a and es_titular;
  insert into public.citas (user_id, perfil_id, medico, fecha, hora, motivo)
  select usuario_b, id, 'Prueba RLS', current_date, time '08:01', 'RLS_TEST_B'
  from public.perfiles_familiares where user_id = usuario_b and es_titular;
  insert into public.medicamentos (user_id, perfil_id, nombre)
  select usuario_a, id, 'RLS_TEST_MED_A' from public.perfiles_familiares where user_id = usuario_a and es_titular;
  insert into public.medicamentos (user_id, perfil_id, nombre)
  select usuario_b, id, 'RLS_TEST_MED_B' from public.perfiles_familiares where user_id = usuario_b and es_titular;
  insert into public.tomas (user_id, perfil_id, medicamento_id, fecha, hora)
  select usuario_a, m.perfil_id, m.id, current_date, time '08:00'
  from public.medicamentos m where m.user_id = usuario_a and m.nombre = 'RLS_TEST_MED_A';
  insert into public.tomas (user_id, perfil_id, medicamento_id, fecha, hora)
  select usuario_b, m.perfil_id, m.id, current_date, time '08:01'
  from public.medicamentos m where m.user_id = usuario_b and m.nombre = 'RLS_TEST_MED_B';
  insert into public.mediciones (user_id, perfil_id, tipo, valor, unidad)
  select usuario_a, id, 'peso', 60, 'kg' from public.perfiles_familiares where user_id = usuario_a and es_titular;
  insert into public.mediciones (user_id, perfil_id, tipo, valor, unidad)
  select usuario_b, id, 'peso', 61, 'kg' from public.perfiles_familiares where user_id = usuario_b and es_titular;
  insert into public.eventos (user_id, perfil_id, titulo, fecha)
  select usuario_a, id, 'RLS_TEST_EVENT_A', current_date from public.perfiles_familiares where user_id = usuario_a and es_titular;
  insert into public.eventos (user_id, perfil_id, titulo, fecha)
  select usuario_b, id, 'RLS_TEST_EVENT_B', current_date from public.perfiles_familiares where user_id = usuario_b and es_titular;
  insert into public.notificaciones (user_id, perfil_id, titulo)
  select usuario_a, id, 'RLS_TEST_NOTICE_A' from public.perfiles_familiares where user_id = usuario_a and es_titular;
  insert into public.notificaciones (user_id, perfil_id, titulo)
  select usuario_b, id, 'RLS_TEST_NOTICE_B' from public.perfiles_familiares where user_id = usuario_b and es_titular;
end
$$;

select set_config('app.rls_test.profile_a', (
  select id::text from public.perfiles_familiares
  where user_id = '11111111-1111-4111-8111-111111111111' and es_titular
), true);
select set_config('app.rls_test.profile_b', (
  select id::text from public.perfiles_familiares
  where user_id = '22222222-2222-4222-8222-222222222222' and es_titular
), true);
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

do $$
begin
  if not exists (select 1 from public.perfiles_familiares where user_id = auth.uid() and es_titular) then
    raise exception 'El usuario A no puede leer su propio perfil titular';
  end if;
  if exists (select 1 from public.perfiles_familiares where user_id = '22222222-2222-4222-8222-222222222222') then
    raise exception 'El usuario A puede leer el perfil del usuario B';
  end if;
  if (select count(*) from public.citas where motivo = 'RLS_TEST_A') <> 1 then
    raise exception 'El usuario A no puede leer su propio registro';
  end if;
  if exists (select 1 from public.citas where motivo = 'RLS_TEST_B') then
    raise exception 'El usuario A puede leer registros del usuario B';
  end if;
  if exists (select 1 from public.medicamentos where nombre = 'RLS_TEST_MED_B')
     or exists (select 1 from public.tomas t join public.medicamentos m on m.id = t.medicamento_id where m.nombre = 'RLS_TEST_MED_B')
     or exists (select 1 from public.mediciones where user_id = '22222222-2222-4222-8222-222222222222')
     or exists (select 1 from public.eventos where titulo = 'RLS_TEST_EVENT_B')
     or exists (select 1 from public.notificaciones where titulo = 'RLS_TEST_NOTICE_B') then
    raise exception 'El usuario A puede leer registros de otras tablas del usuario B';
  end if;

  begin
    insert into public.perfiles_familiares (user_id, nombre, parentesco, autorizacion_datos_en)
    values ('22222222-2222-4222-8222-222222222222', 'RLS_TEST', 'Prueba', now());
    raise exception 'El usuario A pudo insertar un perfil del usuario B';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.citas (user_id, perfil_id, medico, fecha, hora, motivo)
    values (auth.uid(), current_setting('app.rls_test.profile_b')::uuid, 'Prueba RLS', current_date, time '08:02', 'RLS_TEST_FOREIGN_PROFILE');
    raise exception 'El usuario A pudo asignar una cita al perfil del usuario B';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.mediciones (user_id, perfil_id, tipo, valor)
    values ('22222222-2222-4222-8222-222222222222', current_setting('app.rls_test.profile_b')::uuid, 'peso', 62);
    raise exception 'El usuario A pudo insertar una medición del usuario B';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
do $$
begin
  if not exists (select 1 from public.citas where motivo = 'RLS_TEST_B') then
    raise exception 'El usuario B no puede leer su propio registro';
  end if;
  if exists (select 1 from public.citas where motivo = 'RLS_TEST_A') then
    raise exception 'El usuario B puede leer registros del usuario A';
  end if;
  if exists (select 1 from public.medicamentos where nombre = 'RLS_TEST_MED_A')
     or exists (select 1 from public.tomas t join public.medicamentos m on m.id = t.medicamento_id where m.nombre = 'RLS_TEST_MED_A')
     or exists (select 1 from public.mediciones where user_id = '11111111-1111-4111-8111-111111111111')
     or exists (select 1 from public.eventos where titulo = 'RLS_TEST_EVENT_A')
     or exists (select 1 from public.notificaciones where titulo = 'RLS_TEST_NOTICE_A') then
    raise exception 'El usuario B puede leer registros de otras tablas del usuario A';
  end if;

  begin
    insert into public.citas (user_id, perfil_id, medico, fecha, hora, motivo)
    values (auth.uid(), current_setting('app.rls_test.profile_a')::uuid, 'Prueba RLS', current_date, time '08:03', 'RLS_TEST_FOREIGN_PROFILE');
    raise exception 'El usuario B pudo asignar una cita al perfil del usuario A';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.citas set perfil_id = (
      current_setting('app.rls_test.profile_a')::uuid
    ) where motivo = 'RLS_TEST_B';
    raise exception 'El usuario B pudo reasignar su cita al perfil del usuario A';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

reset role;
rollback;
