"use client";
import Link from "next/link";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Seccion, Tarjeta } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useAgendaData, useLoad, useUsuario } from "@/lib/hooks";
import { dosisDelDia, medicionTexto, type Medicion } from "@/lib/agenda";
import { cuando, encabezadoDia, estadoCita, fechaCorta, hoy, iso } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";
import { usePerfilActivo } from "@/lib/active-profile";

function Anillo({ pct }: { pct: number }) {
  const r = 34, c = Math.PI * r;
  return (
    <div className="anillo" role="img" aria-label={`${pct}% de dosis de hoy`}>
      <svg viewBox="0 0 88 50" width="88"><path d="M10 44a34 34 0 0 1 68 0" fill="none" stroke="#edf5e1" strokeWidth="9" strokeLinecap="round" />
        <path d="M10 44a34 34 0 0 1 68 0" fill="none" stroke="#acf52f" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} /></svg>
      <b>{pct}%</b><small>Dosis de hoy</small>
    </div>
  );
}

export default function Inicio() {
  const { perfilActivoId } = usePerfilActivo();
  const { data, loading, error, recargar } = useAgendaData();
  const u = useUsuario();
  const ult = useLoad(async (sb) => {
    if (!perfilActivoId) return null;
    const { data } = await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).eq("tipo", "presion").order("medido_en", { ascending: false }).limit(1);
    return (data?.[0] ?? null) as Medicion | null;
  }, perfilActivoId ?? "sin-perfil");
  const [cargando, setCargando] = useState(false);

  const nombre = (u.data?.perfil?.nombre as string | undefined)?.split(" ")[0] ?? "";

  async function ejemplo() {
    setCargando(true);
    if (!perfilActivoId) { setCargando(false); return; }
    await getSupabase().rpc("cargar_datos_ejemplo", { p_perfil_id: perfilActivoId });
    setCargando(false); recargar(); ult.recargar(); u.recargar();
  }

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

      {vacio && (
        <Tarjeta className="azul">
          <strong style={{ fontSize: 18 }}>Empieza con datos de ejemplo</strong>
          <span className="sub">Carga citas, un medicamento y mediciones para recorrer toda la app. Puedes borrarlos cuando quieras.</span>
          <Btn onClick={ejemplo} disabled={cargando}>{cargando ? "Cargando…" : "Cargar datos de ejemplo"}</Btn>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="resumen">
          <div>
            <p className="eyebrow">Plan de hoy</p>
            <h2 style={{ fontSize: 22 }}>Mi día de salud</h2>
            <p className="sub">{tomadas} de {hoyDosis.length} dosis hoy</p>
            <p className="sub" style={{ color: "var(--oceano)", fontWeight: 600 }}>{pend.length} recordatorio{pend.length === 1 ? "" : "s"} pendiente{pend.length === 1 ? "" : "s"}</p>
          </div>
          <Anillo pct={pct} />
        </div>
      </Tarjeta>

      <Seccion titulo="Registro rápido">
        <div className="atajos">
          <Link href="/citas/nueva" className="atajo"><Icon name="cita" />Nueva cita</Link>
          <Link href="/medicamentos/nuevo" className="atajo"><Icon name="dosis" />Medicamento</Link>
          <Link href="/mi-salud/nueva" className="atajo"><Icon name="medicion" />Medición</Link>
        </div>
      </Seccion>

      <Seccion titulo="Lo próximo" accion={<Btn variant="neutro" href="/calendario" icon="cita">Calendario</Btn>}>
        <div className="lista">
          {proxCita && <Fila href={`/citas/${proxCita.id}`} titulo={proxCita.motivo || "Cita médica"} sub={`${cuando(proxCita.fecha, proxCita.hora).toUpperCase()} · ${proxCita.medico}`} estado={estadoCita[proxCita.estado]} />}
          {proxDosis && <Fila href={`/medicamentos/${proxDosis.med.id}`} titulo={`Dosis ${proxDosis.hora < "12:00" ? "de la mañana" : "de la noche"}`} sub={`HOY · ${proxDosis.hora} · ${proxDosis.med.nombre} · ${proxDosis.med.dosis ?? ""} ${proxDosis.med.unidad}`} estado="Pendiente" />}
          {data && !proxCita && !proxDosis && <p className="sub">No tienes nada pendiente por ahora.</p>}
        </div>
      </Seccion>

      <Seccion titulo="Tu actividad reciente">
        {ult.data ? (
          <Tarjeta>
            <strong>Presión arterial · {medicionTexto(ult.data)}</strong>
            <span className="sub">Último registro: {fechaCorta(iso(new Date(ult.data.medido_en)))}. Revisa tu evolución y tus rangos de referencia.</span>
            <Link href="/mi-salud/evolucion" style={{ color: "var(--accion)", fontWeight: 700 }}>Consultar evolución ›</Link>
          </Tarjeta>
        ) : <p className="sub">Aún no tienes mediciones registradas.</p>}
      </Seccion>
    </Shell>
  );
}
