"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Cargando, Tarjeta } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { cuando, fechaCorta, hhmm, iso } from "@/lib/format";
import { medicionTexto } from "@/lib/agenda";

function Contenido() {
  const q = useSearchParams();
  const tipo = q.get("tipo") ?? "";
  const id = q.get("id") ?? "";
  const { data } = useLoad(async (sb) => {
    const tabla = { cita: "citas", medicamento: "medicamentos", medicion: "mediciones" }[tipo];
    if (tabla) return (await sb.from(tabla).select("*").eq("id", id).maybeSingle()).data as any;
    if (tipo === "dosis") return (await sb.from("medicamentos").select("*").eq("id", id).maybeSingle()).data as any;
    return null;
  }, [tipo, id]);

  if (tipo === "google") return (
    <Shell titulo="Google conectado" back="/perfil">
      <Aviso titulo="Google Calendar conectado" texto="La cita de ejemplo ya se puede ver en ambos calendarios." />
      <Btn full href="/integraciones/google">Gestionar permisos</Btn>
    </Shell>
  );
  if (!data) return <Shell titulo="Listo"><Cargando /></Shell>;

  const cfg: Record<string, { t: string; eyebrow: string; titulo: string; texto: string; ok: string; botones: React.ReactNode }> = {
    cita: { t: "Cita guardada", eyebrow: "Citas médicas", titulo: "Tu cita está programada", ok: "Cita guardada", texto: `${cuando(data.fecha, data.hora)} · ${data.medico}. Recordatorio: ${data.recordatorio}.`, botones: <><Btn full href="/citas">Volver a citas</Btn><Btn full variant="neutro" href="/calendario" icon="cita">Ver calendario</Btn></> },
    medicamento: { t: "Tratamiento programado", eyebrow: "Medicamentos", titulo: "Horario registrado", ok: "Tratamiento programado", texto: `${data.nombre} · ${data.dosis ?? ""} ${data.unidad} · ${(data.horarios ?? []).map(hhmm).join(", ")} a partir del ${fechaCorta(data.fecha_inicio)}. Aviso: ${String(data.recordatorio).toLowerCase()}.`, botones: <Btn full href="/medicamentos">Ver medicamentos</Btn> },
    dosis: { t: "Dosis tomada", eyebrow: "Registro de toma", titulo: "Dosis registrada", ok: "Dosis marcada como tomada", texto: `${q.get("hora") ?? ""} · ${data.nombre} ${data.dosis ?? ""} ${data.unidad}.`, botones: <><Btn full href="/medicamentos">Volver a medicamentos</Btn><Btn full variant="neutro" href="/">Ir a inicio</Btn></> },
    medicion: { t: "Medición guardada", eyebrow: "Registros personales", titulo: data.tipo === "presion" ? "Presión arterial registrada" : "Medición registrada", ok: "Registro guardado", texto: `${medicionTexto(data)} · ${new Date(data.medido_en).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.`, botones: <><Btn full href="/mi-salud/evolucion">Consultar evolución</Btn><Btn full variant="neutro" href="/mi-salud">Volver a Mi salud</Btn></> },
  };
  const c = cfg[tipo];
  if (!c) return null;
  return (
    <Shell titulo={c.t} back="/">
      <p className="eyebrow">{c.eyebrow}</p>
      <h1 style={{ fontSize: 30 }}>{c.titulo}</h1>
      <Aviso titulo={c.ok} texto={c.texto} />
      {c.botones}
    </Shell>
  );
}
export default function Listo() { return <Suspense fallback={null}><Contenido /></Suspense>; }
