"use client";
import Link from "next/link";
import { AvisoActivarPush } from "@/components/AvisoActivarPush";
import { HoyFamilia } from "@/components/HoyFamilia";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Seccion, Tarjeta } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useAgendaData, useLoad, useUsuario } from "@/lib/hooks";
import { dosisDelDia, medicionTexto, type Medicion } from "@/lib/agenda";
import { cuando, encabezadoDia, estadoCita, fechaCorta, hoy, iso } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";
import { nombreContacto, telefonoDe } from "@/lib/salud-utils";

function Anillo({ pct }: { pct: number }) {
  // Arco abierto de 270° como en el diseño
  const r = 34, c = 2 * Math.PI * r, arco = c * 0.75;
  return (
    <div className="anillo" role="img" aria-label={`${pct}% de dosis de hoy`}>
      <svg viewBox="0 0 88 88" aria-hidden="true">
        <defs><linearGradient id="anillo-grad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#acf52f" /><stop offset="1" stopColor="#ffe46a" /></linearGradient></defs>
        <circle className="anillo-pista" cx="44" cy="44" r={r} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${arco} ${c}`} transform="rotate(135 44 44)" />
        {pct > 0 && <circle className="anillo-progreso" cx="44" cy="44" r={r} fill="none" stroke="url(#anillo-grad)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(pct / 100) * arco} ${c}`} transform="rotate(135 44 44)" />}
      </svg>
      <span className="anillo-centro"><b>{pct}%</b></span>
      <small className="anillo-pie">Dosis de hoy</small>
    </div>
  );
}

function Proximo({ href, icono, tono, cuando, titulo, sub, estado }: { href: string; icono: "cita" | "dosis"; tono: "lima" | "menta"; cuando: string; titulo: string; sub: string; estado: string }) {
  return (
    <Link href={href} className="proximo">
      <span className={`proximo-ico ${tono}`}><Icon name={icono} size={20} /></span>
      <span className="proximo-txt"><small>{cuando}</small><strong>{titulo}</strong><span>{sub}</span></span>
      <span className={`proximo-estado${estado === "Pendiente" ? " pend" : ""}`}>{estado}</span>
    </Link>
  );
}

export default function Inicio() {
  const { perfilActivoId, perfilActivo } = usePerfilActivo();
  const tel = telefonoDe(perfilActivo?.contacto_emergencia);
  const { data, loading, error } = useAgendaData();
  const u = useUsuario();
  const ult = useLoad(async (sb) => {
    if (!perfilActivoId) return null;
    const { data } = await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).eq("tipo", "presion").order("medido_en", { ascending: false }).limit(1);
    return (data?.[0] ?? null) as Medicion | null;
  }, perfilActivoId ?? "sin-perfil");
  const nombre = (u.data?.perfil?.nombre as string | undefined)?.split(" ")[0] ?? "";

  const vacio = data && !data.citas.length && !data.meds.length;
  const hoyDosis = data ? dosisDelDia(data.meds, data.tomas, hoy()) : [];
  const tomadas = hoyDosis.filter((d) => d.estado === "tomada").length;
  const pend = hoyDosis.filter((d) => d.estado === "pendiente");
  const pct = hoyDosis.length ? Math.round((tomadas / hoyDosis.length) * 100) : 0;
  const proxCita = data?.citas.find((c) => ["programada", "confirmada"].includes(c.estado) && c.fecha >= hoy());
  const proxDosis = pend[0];

  return (
    <Shell>
      {loading && <Cargando />}
      {error && <ErrorMsg texto={error} />}
      <div className="titulo"><div>
        <p className="eyebrow">{encabezadoDia(hoy())}</p>
        <h1>Hola{nombre ? `, ${nombre}` : ""}</h1></div>
        <Btn variant="neutro" href="/perfil" icon="perfil">Mi perfil</Btn>
      </div>
      <AvisoActivarPush />
      <HoyFamilia />

      {vacio && (
        <Tarjeta className="azul">
          <strong style={{ fontSize: 18 }}>Tu espacio está listo</strong>
          <span className="sub">Aún no tienes citas ni medicamentos registrados. Añade información real cuando quieras empezar.</span>
          <Btn href="/citas/nueva" icon="anadir">Registrar una cita</Btn>
        </Tarjeta>
      )}

      <div className="inicio-grid">
        <div className="inicio-main">
          <section className="plan-hoy">
            <div>
              <p className="eyebrow">Plan de hoy</p>
              <h2>Mi día de salud</h2>
              <p className="plan-dosis">{tomadas} de {hoyDosis.length} dosis tomada{hoyDosis.length === 1 ? "" : "s"}</p>
              <p className="plan-pend">{pend.length} recordatorio{pend.length === 1 ? "" : "s"} pendiente{pend.length === 1 ? "" : "s"}</p>
            </div>
            <Anillo pct={pct} />
          </section>

          <Seccion titulo="Registro rápido">
            <div className="atajos">
              <Link href="/citas/nueva" className="atajo"><Icon name="cita" />Nueva cita</Link>
              <Link href="/medicamentos/nuevo" className="atajo"><Icon name="dosis" />Medicamento</Link>
              <Link href="/mi-salud/nueva" className="atajo"><Icon name="medicion" />Medición</Link>
            </div>
          </Seccion>

          <Seccion titulo="Lo próximo" accion={<Btn variant="neutro" href="/calendario" icon="cita">Calendario</Btn>}>
            <div className="lista">
              {proxCita && <Proximo href={`/citas/${proxCita.id}`} icono="cita" tono="lima" cuando={cuando(proxCita.fecha, proxCita.hora).toUpperCase()} titulo={proxCita.motivo || "Cita médica"} sub={proxCita.medico ?? ""} estado={estadoCita[proxCita.estado]} />}
              {proxDosis && <Proximo href={`/medicamentos/${proxDosis.med.id}`} icono="dosis" tono="menta" cuando={`HOY · ${proxDosis.hora}`} titulo={`Dosis ${proxDosis.hora < "12:00" ? "de la mañana" : proxDosis.hora < "18:00" ? "de la tarde" : "de la noche"}`} sub={`${proxDosis.med.nombre} · ${proxDosis.med.dosis ?? ""} ${proxDosis.med.unidad}`} estado="Pendiente" />}
              {data && !proxCita && !proxDosis && <p className="sub">No tienes nada pendiente por ahora.</p>}
            </div>
          </Seccion>
        </div>

        <aside className="inicio-lado">

          <Tarjeta className="lado-card">
            <h2 className="lado-h">Tu actividad reciente</h2>
            {ult.data ? (
              <>
                <strong>Presión arterial · {medicionTexto(ult.data)}</strong>
                <span className="sub">Último registro: {fechaCorta(iso(new Date(ult.data.medido_en)))}. Revisa tu evolución y tus rangos de referencia.</span>
                <Link href="/mi-salud/evolucion" className="lado-link">Consultar evolución ›</Link>
              </>
            ) : (
              <>
                <span className="sub">Aún no tienes mediciones registradas.</span>
                <Link href="/mi-salud/nueva" className="lado-link">Registrar una medición ›</Link>
              </>
            )}
          </Tarjeta>
          {pend.length > 0 && (
            <section className="tarjeta lado-card recordatorio">
              <Icon name="aviso" />
              <h2 className="lado-h">{pend.length === 1 ? "Un recordatorio pendiente" : `${pend.length} recordatorios pendientes`}</h2>
              <span>{pend[0].hora} · {pend[0].med.nombre}</span>
              <Link href="/notificaciones" className="lado-link">Ver notificaciones ›</Link>
            </section>
          )}
          <Tarjeta className="lado-card">
            <span className="lado-ico"><Icon name="perfil" /></span>
            <h2 className="lado-h">Salud familiar</h2>
            <span className="sub">Gestiona los perfiles y sus permisos.</span>
            <Link href="/perfil" className="lado-link">Ver perfiles ›</Link>
          </Tarjeta>
          <section className="tarjeta lado-card sos-card">
            <h2 className="lado-h">En caso de emergencia</h2>
            <Link href="/emergencia" className="sos-fila"><span className="sos-ico rojo"><Icon name="emergencia" size={20} /></span><span className="sos-txt"><b>Ficha de emergencia</b><small>Alergias, medicamentos y contacto</small></span><Icon name="abrir" size={18} /></Link>
            {tel
              ? <a href={`tel:${tel}`} className="sos-fila"><span className="sos-ico verde"><Icon name="telefono" size={20} /></span><span className="sos-txt"><b>Llamar a {nombreContacto(perfilActivo?.contacto_emergencia) || "mi contacto"}</b><small>{tel}</small></span><Icon name="abrir" size={18} /></a>
              : <Link href={perfilActivo ? `/perfil/familia/${perfilActivo.id}` : "/perfil"} className="sos-fila"><span className="sos-ico verde"><Icon name="telefono" size={20} /></span><span className="sos-txt"><b>Agregar contacto de emergencia</b><small>Para llamarlo con un toque</small></span><Icon name="abrir" size={18} /></Link>}
          </section>
        </aside>
      </div>
    </Shell>
  );
}
