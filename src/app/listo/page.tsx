"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Cargando } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { cuando, fechaCorta, hhmm } from "@/lib/format";
import { medicionTexto, type Medicion } from "@/lib/agenda";
import { usePerfilActivo } from "@/lib/active-profile";

type RegistroListo = {
  id: string;
  tipo?: string;
  fecha?: string;
  hora?: string;
  medico?: string | null;
  recordatorio?: string | null;
  nombre?: string;
  dosis?: number | null;
  unidad?: string;
  horarios?: string[];
  fecha_inicio?: string;
  medido_en?: string;
  sistolica?: number | null;
  diastolica?: number | null;
  valor?: number | null;
};

function Contenido() {
  const q = useSearchParams();
  const { perfilActivoId } = usePerfilActivo();
  const tipo = q.get("tipo") ?? "";
  const id = q.get("id") ?? "";
  const { data } = useLoad(async (sb) => {
    if (!perfilActivoId) return null;
    const tabla = { cita: "citas", medicamento: "medicamentos", medicion: "mediciones" }[tipo];
    if (tabla) return (await sb.from(tabla).select("*").eq("id", id).eq("perfil_id", perfilActivoId).maybeSingle()).data as RegistroListo | null;
    if (tipo === "dosis") return (await sb.from("medicamentos").select("*").eq("id", id).eq("perfil_id", perfilActivoId).maybeSingle()).data as RegistroListo | null;
    return null;
  }, `${tipo}:${id}:${perfilActivoId ?? ""}`);

  if (tipo === "google") return (
    <Shell titulo="Google conectado" back="/perfil">
      <Aviso titulo="Google Calendar conectado" texto="La cita de ejemplo ya se puede ver en ambos calendarios." />
      <Btn full href="/integraciones/google">Gestionar permisos</Btn>
    </Shell>
  );
  if (!data) return <Shell titulo="Listo"><Cargando /></Shell>;

  const cfg: Record<string, { t: string; eyebrow: string; titulo: string; texto: string; ok: string; botones: React.ReactNode }> = {
    cita: { t: "Cita guardada", eyebrow: "Citas médicas", titulo: "Tu cita está programada", ok: "Cita guardada", texto: `${data.fecha && data.hora ? cuando(data.fecha, data.hora) : "Fecha no disponible"} · ${data.medico ?? ""}. Recordatorio: ${data.recordatorio ?? ""}.`, botones: <><Btn full href="/citas">Volver a citas</Btn><Btn full variant="neutro" href="/calendario" icon="cita">Ver calendario</Btn></> },
    medicamento: { t: "Tratamiento programado", eyebrow: "Medicamentos", titulo: "Horario registrado", ok: "Tratamiento programado", texto: `${data.nombre ?? ""} · ${data.dosis ?? ""} ${data.unidad ?? ""} · ${(data.horarios ?? []).map(hhmm).join(", ")} a partir del ${data.fecha_inicio ? fechaCorta(data.fecha_inicio) : "fecha no disponible"}. Aviso: ${String(data.recordatorio ?? "").toLowerCase()}.`, botones: <Btn full href="/medicamentos">Ver medicamentos</Btn> },
    dosis: { t: "Dosis tomada", eyebrow: "Registro de toma", titulo: "Dosis registrada", ok: "Dosis marcada como tomada", texto: `${q.get("hora") ?? ""} · ${data.nombre} ${data.dosis ?? ""} ${data.unidad}.`, botones: <><Btn full href="/medicamentos">Volver a medicamentos</Btn><Btn full variant="neutro" href="/app">Ir a inicio</Btn></> },
    medicion: { t: "Medición guardada", eyebrow: "Registros personales", titulo: data.tipo === "presion" ? "Presión arterial registrada" : "Medición registrada", ok: "Registro guardado", texto: `${medicionTexto(data as Medicion)} · ${new Date(data.medido_en ?? "").toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.`, botones: <><Btn full href="/mi-salud/evolucion">Consultar evolución</Btn><Btn full variant="neutro" href="/mi-salud">Volver a Mi salud</Btn></> },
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
