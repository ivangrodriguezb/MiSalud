import { hhmm, hoy, suma, parse } from "./format";

export type Cita = { id: string; medico: string; especialidad: string | null; institucion: string | null; direccion: string | null; fecha: string; hora: string; motivo: string | null; observaciones: string | null; estado: string; recordatorio: string; resultados: string | null; indicaciones: string | null; documento_path?: string | null; recordatorios_extra?: { dia: 0 | -1; hora: string }[]; perfil_id?: string };
export type Medicamento = { id: string; nombre: string; dosis: number | null; unidad: string; frecuencia: string; horarios: string[]; fecha_inicio: string; fecha_fin: string | null; medico: string | null; cantidad: number | null; instrucciones: string | null; observaciones: string | null; recordatorio: string; activo: boolean; perfil_id?: string };
export type Toma = { id: string; medicamento_id: string; fecha: string; hora: string; estado: "pendiente" | "tomada" | "omitida"; perfil_id?: string };
export type Medicion = { id: string; tipo: string; sistolica: number | null; diastolica: number | null; valor: number | null; unidad: string | null; medido_en: string; sintomas: string | null; observaciones: string | null };
export type Evento = { id: string; titulo: string; detalle: string | null; tipo: string; fecha: string; hora: string | null; perfil_id?: string };

export type Dosis = { key: string; med: Medicamento; fecha: string; hora: string; estado: "pendiente" | "tomada" | "omitida" };

export const dosisTexto = (m: Medicamento) => `${m.nombre} · ${m.dosis ?? ""} ${m.unidad}`.replace("  ", " ").trim();

export function dosisDelDia(meds: Medicamento[], tomas: Toma[], fecha: string): Dosis[] {
  const out: Dosis[] = [];
  for (const med of meds) {
    if (!med.activo || fecha < med.fecha_inicio || (med.fecha_fin && fecha > med.fecha_fin)) continue;
    for (const h of med.horarios ?? []) {
      const hora = hhmm(h);
      const t = tomas.find((x) => x.medicamento_id === med.id && x.fecha === fecha && hhmm(x.hora) === hora);
      out.push({ key: `${med.id}|${fecha}|${hora}`, med, fecha, hora, estado: t?.estado ?? "pendiente" });
    }
  }
  return out.sort((a, b) => a.hora.localeCompare(b.hora));
}

export type TipoEv = "Cita" | "Medicamento" | "Examen" | "Control" | "Tratamiento" | "Recordatorio";
export type ItemAgenda = { key: string; hora: string; titulo: string; sub: string; tipo: TipoEv; estado: string; href: string; perfil?: string };

export function agendaDelDia(fecha: string, citas: Cita[], meds: Medicamento[], tomas: Toma[], eventos: Evento[]): ItemAgenda[] {
  const items: ItemAgenda[] = [];
  citas.filter((c) => c.fecha === fecha && c.estado !== "cancelada").forEach((c) =>
    items.push({ key: "c" + c.id, hora: hhmm(c.hora), titulo: c.motivo || "Cita médica", sub: `Cita médica · ${c.medico}`, tipo: "Cita", estado: c.estado === "confirmada" ? "Confirmada" : c.estado === "realizada" ? "Realizada" : "Programada", href: `/citas/${c.id}`, perfil: c.perfil_id }));
  dosisDelDia(meds, tomas, fecha).forEach((d) =>
    items.push({ key: "d" + d.key, hora: d.hora, titulo: d.med.nombre, sub: `Medicamento · ${d.med.dosis ?? ""} ${d.med.unidad}`, tipo: "Medicamento", estado: d.estado === "tomada" ? "Tomada" : d.estado === "omitida" ? "Omitida" : "Pendiente", href: `/medicamentos/${d.med.id}`, perfil: d.med.perfil_id }));
  eventos.filter((e) => e.fecha === fecha).forEach((e) =>
    items.push({ key: "e" + e.id, hora: hhmm(e.hora), titulo: e.titulo, sub: e.detalle || e.tipo, tipo: e.tipo as TipoEv, estado: "", href: "/notificaciones", perfil: e.perfil_id }));
  return items.sort((a, b) => a.hora.localeCompare(b.hora));
}

export const semanaDe = (fecha: string) => {
  const d = parse(fecha);
  const lunes = suma(fecha, -((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => suma(lunes, i));
};
export const esHoy = (f: string) => f === hoy();

export const COLOR_TIPO: Record<TipoEv, string> = {
  Cita: "#19351f", Medicamento: "#7bc414", Examen: "#8a6a50", Control: "#c47a12", Tratamiento: "#185d41", Recordatorio: "#4e6152",
};

export const INDICADORES: Record<string, { nombre: string; unidad: string }> = {
  presion: { nombre: "Presión arterial", unidad: "mmHg" },
  glucosa: { nombre: "Glucosa", unidad: "mg/dL" },
  peso: { nombre: "Peso", unidad: "kg" },
  saturacion: { nombre: "Saturación de oxígeno", unidad: "%" },
  temperatura: { nombre: "Temperatura", unidad: "°C" },
  pulso: { nombre: "Pulso", unidad: "lpm" },
};
export const medicionTexto = (m: Medicion) =>
  m.tipo === "presion" ? `${m.sistolica}/${m.diastolica} mmHg` : `${String(m.valor ?? "").replace(".", ",")} ${m.unidad ?? INDICADORES[m.tipo]?.unidad ?? ""}`;

/** Colores fáciles de distinguir para cada persona de la familia en el calendario. */
export const COLORES_PERFIL = ["#205d48", "#d99a00", "#c9473d", "#2f6fc4", "#8b5cc6", "#e0702a", "#16968a", "#c43e86"];
