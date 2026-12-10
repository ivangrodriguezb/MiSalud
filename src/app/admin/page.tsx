import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Icon } from "@/components/Icon";
import { esAdmin } from "@/lib/admin";
import { supabaseAdmin, supabaseDeSesion } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

const TZ = "America/Bogota";
const dia = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });
const fechaCorta = (d?: string | null) => (d ? new Date(d).toLocaleString("es-CO", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");
const contar = <T,>(lista: T[], clave: (x: T) => string | null | undefined) => {
  const m = new Map<string, number>();
  for (const x of lista) { const k = clave(x); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const NOMBRE_RUTA: Record<string, string> = { "/": "Portada", "/login": "Acceso", "/app": "Inicio de la app", "/compartir": "Recordatorio compartido", "/privacidad": "Privacidad", "/terminos": "Términos" };

type Visita = { fecha: string; ruta: string; visitante: string; origen: string | null; dispositivo: string | null; con_sesion: boolean };

function Tarjeta({ icono, titulo, valor, nota }: { icono: Parameters<typeof Icon>[0]["name"]; titulo: string; valor: string | number; nota?: string }) {
  return (
    <div className="adm-kpi"><span className="adm-kpi-ico"><Icon name={icono} size={20} /></span><p>{titulo}</p><b>{valor}</b>{nota && <small>{nota}</small>}</div>
  );
}
function Barras({ datos, total }: { datos: [string, number][]; total: number }) {
  return (
    <ul className="adm-barras">{datos.length ? datos.map(([k, n]) => (
      <li key={k}><span>{k}</span><i style={{ width: `${Math.max(4, (n / Math.max(1, total)) * 100)}%` }} /><b>{n}</b></li>
    )) : <li className="adm-vacio">Todavía no hay datos.</li>}</ul>
  );
}


async function datosPanel() {
  const db = supabaseAdmin();
  const ahora = Date.now();
  const hace = (dias: number) => new Date(ahora - dias * 864e5).toISOString();
  const hoy = dia(new Date());

  const [usuariosR, perfilesR, citasR, medsR, medicionesR, pushR, nombresR, visitasR, avisosR, auditR] = await Promise.all([
    db.auth.admin.listUsers({ perPage: 1000 }),
    db.from("perfiles_familiares").select("user_id"),
    db.from("citas").select("user_id"),
    db.from("medicamentos").select("user_id"),
    db.from("mediciones").select("user_id"),
    db.from("push_subscriptions").select("user_id"),
    db.from("profiles").select("id,nombre"),
    db.from("visitas").select("fecha,ruta,visitante,origen,dispositivo,con_sesion").gte("fecha", hace(30)).order("fecha", { ascending: false }).limit(50000),
    db.from("recordatorios_enviados").select("estado,canal,enviado_en").gte("enviado_en", hace(7)).limit(20000),
    db.from("auditoria").select("evento,fecha,email_hash").gte("fecha", hace(7)).limit(20000),
  ]);

  const usuarios = usuariosR.data?.users ?? [];
  const porUsuario = (filas: { user_id: string }[] | null) => { const m = new Map<string, number>(); for (const f of filas ?? []) m.set(f.user_id, (m.get(f.user_id) ?? 0) + 1); return m; };
  const perfiles = porUsuario(perfilesR.data), citas = porUsuario(citasR.data), meds = porUsuario(medsR.data), mediciones = porUsuario(medicionesR.data), push = porUsuario(pushR.data);
  const nombres = new Map((nombresR.data ?? []).map((p) => [p.id as string, p.nombre as string]));

  const visitas = (visitasR.data ?? []) as Visita[];
  const visitasHoy = visitas.filter((v) => dia(v.fecha) === hoy);
  const visitas7 = visitas.filter((v) => v.fecha >= hace(7));
  const unicos = (l: Visita[]) => new Set(l.map((v) => `${dia(v.fecha)}|${v.visitante}`)).size;
  const nuevos7 = usuarios.filter((u) => u.created_at >= hace(7)).length;
  const activos7 = usuarios.filter((u) => u.last_sign_in_at && u.last_sign_in_at >= hace(7)).length;
  const sinSesion7 = visitas7.filter((v) => !v.con_sesion);
  const conversion = unicos(sinSesion7) ? Math.round((nuevos7 / unicos(sinSesion7)) * 1000) / 10 : 0;

  // últimos 14 días
  const dias14 = Array.from({ length: 14 }, (_, i) => dia(new Date(ahora - (13 - i) * 864e5)));
  const serie = dias14.map((d) => ({ d, vistas: visitas.filter((v) => dia(v.fecha) === d).length, personas: new Set(visitas.filter((v) => dia(v.fecha) === d).map((v) => v.visitante)).size, registros: usuarios.filter((u) => dia(u.created_at) === d).length }));
  const maxSerie = Math.max(1, ...serie.map((s) => s.personas));

  const paginas = contar(visitas7, (v) => NOMBRE_RUTA[v.ruta] ?? (v.ruta.split("/")[1] ? `/${v.ruta.split("/")[1]}` : v.ruta)).slice(0, 8);
  const origenes = contar(visitas7.filter((v) => !v.con_sesion), (v) => v.origen ?? "Directo o enlace copiado").slice(0, 8);
  const dispositivos = contar(visitas7, (v) => v.dispositivo);

  const avisos = avisosR.data ?? [];
  const avisosEnviados = avisos.filter((a) => a.estado === "enviado" || a.estado === "sent").length;
  const avisosFallidos = avisos.filter((a) => a.estado && !["enviado", "sent", "pendiente"].includes(a.estado)).length;
  const ultimoAviso = avisos.map((a) => a.enviado_en).filter(Boolean).sort().at(-1) as string | undefined;
  const audit = auditR.data ?? [];
  const fallidos24 = audit.filter((a) => a.evento === "login_failed" && a.fecha >= hace(1)).length;
  const bloqueadas = contar(audit.filter((a) => a.evento === "login_failed" && a.fecha >= new Date(ahora - 15 * 6e4).toISOString()), (a) => a.email_hash).filter(([, n]) => n >= 5).length;
  const eventos7 = contar(audit, (a) => a.evento);
  const totalPush = usuarios.filter((u) => push.get(u.id)).length;
  const errores = [usuariosR.error, visitasR.error, avisosR.error, auditR.error].filter(Boolean).map((e) => e!.message);

  return { usuarios, perfiles, citas, meds, mediciones, push, nombres, visitas7, visitasHoy, unicos, nuevos7, activos7, sinSesion7, conversion, serie, maxSerie, paginas, origenes, dispositivos, avisosEnviados, avisosFallidos, ultimoAviso, fallidos24, bloqueadas, eventos7, totalPush, errores, ahora };
}

export default async function Admin() {
  const sesion = await supabaseDeSesion();
  const { data: { user } } = await sesion.auth.getUser();
  if (!esAdmin(user) || !process.env.SUPABASE_SERVICE_ROLE_KEY) notFound();

  const { usuarios, perfiles, citas, meds, mediciones, push, nombres, visitas7, visitasHoy, unicos, nuevos7, activos7, sinSesion7, conversion, serie, maxSerie, paginas, origenes, dispositivos, avisosEnviados, avisosFallidos, ultimoAviso, fallidos24, bloqueadas, eventos7, totalPush, errores, ahora } = await datosPanel();
  return (
    <Shell titulo="Administración">
      <div className="adm">
        <header className="adm-cab">
          <div><p className="eyebrow">Panel del administrador</p><h1>Así va Mi Salud</h1><p className="sub">Actualizado {fechaCorta(new Date().toISOString())}. Ves la operación de la app, no la información de salud de las personas.</p></div>
        </header>
        {errores.length > 0 && <div className="adm-alerta"><Icon name="alerta" size={18} />No se pudo leer todo: {errores.join(" · ")}</div>}

        <section className="adm-kpis">
          <Tarjeta icono="usuarios" titulo="Personas registradas" valor={usuarios.length} nota={`${nuevos7} nuevas en 7 días`} />
          <Tarjeta icono="perfil" titulo="Entraron en 7 días" valor={activos7} nota={`de ${usuarios.length} cuentas`} />
          <Tarjeta icono="grafica" titulo="Visitantes hoy" valor={unicos(visitasHoy)} nota={`${visitasHoy.length} páginas vistas`} />
          <Tarjeta icono="grafica" titulo="Visitantes en 7 días" valor={unicos(visitas7)} nota={`${visitas7.length} páginas vistas`} />
          <Tarjeta icono="confirmar" titulo="Se registran" valor={`${conversion}%`} nota="de los visitantes nuevos (7 días)" />
          <Tarjeta icono="aviso" titulo="Avisos enviados (7 días)" valor={avisosEnviados} nota={avisosFallidos ? `${avisosFallidos} con error` : "sin errores"} />
        </section>

        <section className="adm-card">
          <h2>Últimos 14 días</h2>
          <div className="adm-serie" role="img" aria-label="Visitantes por día en los últimos 14 días">
            {serie.map((s) => (
              <div key={s.d} className="adm-col" title={`${s.d}: ${s.personas} visitantes, ${s.vistas} páginas, ${s.registros} registros`}>
                <span className="adm-col-n">{s.personas || ""}</span>
                <i style={{ height: `${(s.personas / maxSerie) * 100}%` }} />
                {s.registros > 0 && <em>+{s.registros}</em>}
                <small>{Number(s.d.slice(8))}</small>
              </div>
            ))}
          </div>
          <p className="sub">Barras: personas distintas que visitaron cada día. Etiqueta verde: cuentas nuevas ese día.</p>
        </section>

        <div className="adm-dos">
          <section className="adm-card"><h2>De dónde llegan</h2><Barras datos={origenes} total={sinSesion7.length} /></section>
          <section className="adm-card"><h2>Páginas más vistas</h2><Barras datos={paginas} total={visitas7.length} /></section>
          <section className="adm-card"><h2>Dispositivo</h2><Barras datos={dispositivos} total={visitas7.length} /></section>
          <section className="adm-card">
            <h2>Salud del sistema</h2>
            <ul className="adm-estado">
              <li className={ultimoAviso && ahora - new Date(ultimoAviso).getTime() < 2 * 864e5 ? "ok" : "ojo"}><Icon name="aviso" size={18} />Último aviso enviado: <b>{fechaCorta(ultimoAviso)}</b></li>
              <li className={totalPush ? "ok" : "ojo"}><Icon name="aviso" size={18} />Personas con avisos al celular: <b>{totalPush} de {usuarios.length}</b>{!totalPush && <small>Nadie recibe avisos todavía: cada persona debe activarlos en Perfil, Notificaciones.</small>}</li>
              <li className={fallidos24 > 20 ? "ojo" : "ok"}><Icon name="candado" size={18} />Contraseñas equivocadas (24 h): <b>{fallidos24}</b></li>
              <li className={bloqueadas ? "ojo" : "ok"}><Icon name="escudo" size={18} />Cuentas frenadas ahora por intentos: <b>{bloqueadas}</b></li>
              {eventos7.filter(([e]) => e !== "login_failed").slice(0, 4).map(([e, n]) => <li key={e} className="ok"><Icon name="documento" size={18} />{e.replace(/_/g, " ")} (7 días): <b>{n}</b></li>)}
            </ul>
          </section>
        </div>

        <section className="adm-card">
          <h2>Personas registradas ({usuarios.length})</h2>
          <div className="adm-tabla-wrap">
            <table className="adm-tabla">
              <thead><tr><th>Nombre</th><th>Correo</th><th>Entró con</th><th>Se registró</th><th>Último ingreso</th><th>Perfiles</th><th>Citas</th><th>Medicamentos</th><th>Mediciones</th><th>Avisos</th></tr></thead>
              <tbody>
                {[...usuarios].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((u) => (
                  <tr key={u.id}>
                    <td><b>{nombres.get(u.id) ?? "—"}</b>{esAdmin(u) && <span className="adm-tag">Admin</span>}</td>
                    <td>{u.email}</td>
                    <td>{(u.app_metadata?.providers as string[] | undefined)?.map((p) => (p === "email" ? "Correo" : p === "google" ? "Google" : p)).join(" y ") ?? "Correo"}</td>
                    <td>{fechaCorta(u.created_at)}</td>
                    <td>{fechaCorta(u.last_sign_in_at)}</td>
                    <td>{perfiles.get(u.id) ?? 0}</td><td>{citas.get(u.id) ?? 0}</td><td>{meds.get(u.id) ?? 0}</td><td>{mediciones.get(u.id) ?? 0}</td>
                    <td>{push.get(u.id) ? "Sí" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sub">Solo ves cuántos registros tiene cada persona, no su contenido: la información de salud es privada de cada usuario.</p>
        </section>

        <section className="adm-card">
          <h2>Herramientas</h2>
          <div className="adm-links">
            <a href="https://supabase.com/dashboard/project/seijnmrgtppbnvnugefz" target="_blank" rel="noopener noreferrer"><Icon name="externo" size={18} />Base de datos (Supabase)</a>
            <a href="https://supabase.com/dashboard/project/seijnmrgtppbnvnugefz/auth/users" target="_blank" rel="noopener noreferrer"><Icon name="externo" size={18} />Usuarios en Supabase</a>
            <a href="https://vercel.com/ivangrodriguezbs-projects/misalud-app" target="_blank" rel="noopener noreferrer"><Icon name="externo" size={18} />Publicaciones (Vercel)</a>
            <a href="https://vercel.com/ivangrodriguezbs-projects/misalud-app/logs" target="_blank" rel="noopener noreferrer"><Icon name="externo" size={18} />Errores del servidor</a>
            <a href="https://github.com/ivangrodriguezb/MiSalud" target="_blank" rel="noopener noreferrer"><Icon name="externo" size={18} />Código (GitHub)</a>
          </div>
        </section>
      </div>
    </Shell>
  );
}
