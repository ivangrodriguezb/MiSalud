"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { pdfResumen } from "@/lib/pdf";
import { Btn, Cargando, Titulo, Vacio } from "@/components/ui";
import { usePerfilActivo } from "@/lib/active-profile";
import { useAgendaData, useLoad } from "@/lib/hooks";
import { INDICADORES, medicionTexto, type Medicion } from "@/lib/agenda";
import { edad, estadoCita, fechaCorta, fechaHora, fechaLarga, hhmm, hoy, suma } from "@/lib/format";

export default function Resumen() {
  const { perfilActivo, perfilActivoId } = usePerfilActivo();
  const { data, loading } = useAgendaData();
  const [generando, setGenerando] = useState(false);
  const med = useLoad(async (sb) => {
    if (!perfilActivoId) return [] as Medicion[];
    const desde = new Date(Date.now() - 90 * 86400000).toISOString();
    const { data, error } = await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).gte("medido_en", desde).order("medido_en", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Medicion[];
  }, perfilActivoId ?? "sin-perfil");

  if (loading || !med.data) return <Shell titulo="Resumen para el médico" back="/mi-salud"><Cargando /></Shell>;
  if (!perfilActivo) return <Shell titulo="Resumen para el médico" back="/mi-salud"><Vacio titulo="Primero crea tu perfil" icono="perfil" /></Shell>;

  const meds = (data?.meds ?? []).filter((m) => m.activo);
  const citas = data?.citas ?? [];
  const proximas = citas.filter((c) => c.fecha >= hoy() && ["programada", "confirmada"].includes(c.estado)).slice(0, 3);
  const recientes = citas.filter((c) => c.fecha < hoy()).slice(-3).reverse();
  const tipos = Object.keys(INDICADORES).filter((t) => med.data!.some((m) => m.tipo === t));
  const omitidas = (data?.tomas ?? []).filter((t) => t.estado === "omitida" && t.fecha >= suma(hoy(), -30)).length;

  return (
    <Shell titulo="Resumen para el médico" back="/mi-salud">
      <div className="no-imprimir">
        <Titulo eyebrow="Para tu consulta" titulo="Resumen para el médico" texto="Una hoja con lo importante para mostrar en la consulta. Guárdala en PDF para enviarla por WhatsApp o imprimirla." />
        <Btn full icon="documento" disabled={generando} onClick={async () => { setGenerando(true); try { await pdfResumen(perfilActivo, meds, med.data ?? [], [...recientes, ...proximas], omitidas); } finally { setGenerando(false); } }}>{generando ? "Preparando PDF…" : "Guardar en PDF"}</Btn>
      </div>
      <article className="hoja">
        <header className="hoja-cab">
          <div><p>RESUMEN DE SALUD · MI SALUD</p><h2>{perfilActivo.nombre}</h2>
            <span>Nacimiento: {edad(perfilActivo.fecha_nacimiento)} · Grupo sanguíneo: {perfilActivo.grupo_sanguineo || "—"}</span></div>
          <small>Generado el {fechaLarga(hoy())}</small>
        </header>
        <section><h3>Antecedentes</h3>
          <p><b>Alergias:</b> {perfilActivo.alergias || "No registradas"}</p>
          <p><b>Condiciones:</b> {perfilActivo.condiciones || "No registradas"}</p>
          <p><b>Cirugías:</b> {perfilActivo.cirugias || "No registradas"}</p>
        </section>
        <section><h3>Medicamentos actuales</h3>
          {meds.length ? <table><thead><tr><th>Medicamento</th><th>Dosis</th><th>Horario</th><th>Desde</th></tr></thead><tbody>
            {meds.map((m) => <tr key={m.id}><td>{m.nombre}</td><td>{m.dosis ?? ""} {m.unidad}</td><td>{(m.horarios ?? []).map(hhmm).join(", ")}</td><td>{fechaCorta(m.fecha_inicio)}</td></tr>)}
          </tbody></table> : <p>Ninguno registrado.</p>}
          {omitidas > 0 && <p className="hoja-nota">Dosis omitidas en los últimos 30 días: {omitidas}.</p>}
        </section>
        <section><h3>Mediciones (últimos 90 días)</h3>
          {tipos.length ? <table><thead><tr><th>Indicador</th><th>Último valor</th><th>Fecha</th><th>Registros</th></tr></thead><tbody>
            {tipos.map((t) => { const lista = med.data!.filter((m) => m.tipo === t); return <tr key={t}><td>{INDICADORES[t].nombre}</td><td>{medicionTexto(lista[0])}</td><td>{fechaHora(lista[0].medido_en)}</td><td>{lista.length}</td></tr>; })}
          </tbody></table> : <p>Sin mediciones registradas.</p>}
        </section>
        <section><h3>Citas</h3>
          {[...recientes, ...proximas].length ? <table><thead><tr><th>Fecha</th><th>Motivo</th><th>Profesional</th><th>Estado</th></tr></thead><tbody>
            {[...recientes, ...proximas].map((c) => <tr key={c.id}><td>{fechaCorta(c.fecha)} {hhmm(c.hora)}</td><td>{c.motivo || "Cita médica"}</td><td>{c.medico}</td><td>{estadoCita[c.estado]}</td></tr>)}
          </tbody></table> : <p>Sin citas registradas.</p>}
        </section>
        <footer className="hoja-pie">Información registrada por la persona usuaria en Mi Salud. No reemplaza la historia clínica oficial.</footer>
      </article>
    </Shell>
  );
}
