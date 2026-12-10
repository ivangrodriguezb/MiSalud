"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "./Shell";
import { Btn, Campo, Titulo, Vacio, Aviso } from "./ui";
import { Icon } from "./Icon";
import { getSupabase } from "@/lib/supabase";
import { hoy } from "@/lib/format";
import type { Cita } from "@/lib/agenda";
import { usePerfilActivo } from "@/lib/active-profile";

const ESPECIALIDADES = ["Medicina familiar", "Medicina general", "Cardiología", "Oftalmología", "Dermatología", "Fisioterapia", "Pediatría", "Ginecología", "Otra"];
type RecordatorioExtra = { dia: 0 | -1; hora: string };
const RECORDATORIOS = ["En el momento", "5 minutos antes", "15 minutos antes", "30 minutos antes", "1 día antes"];

export function CitaForm({ inicial }: { inicial?: Cita }) {
  const router = useRouter();
  const { perfilActivoId } = usePerfilActivo();
  const [f, setF] = useState({
    medico: inicial?.medico ?? "", especialidad: inicial?.especialidad ?? "Medicina familiar", institucion: inicial?.institucion ?? "",
    direccion: inicial?.direccion ?? "", fecha: inicial?.fecha ?? hoy(), hora: inicial?.hora?.slice(0, 5) ?? "09:00", motivo: inicial?.motivo ?? "",
    observaciones: inicial?.observaciones ?? "", estado: inicial?.estado ?? "programada", recordatorio: inicial?.recordatorio ?? "1 día antes",
  });
  const [extras, setExtras] = useState<RecordatorioExtra[]>(inicial?.recordatorios_extra ?? []);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [perfilEdicionId] = useState(perfilActivoId);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((current) => ({ ...current, [k]: e.target.value }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const sb = getSupabase();
    const { data: { user } } = await sb.auth.getUser();
    if (!user || !perfilActivoId) { setErr("Selecciona un perfil antes de guardar."); setBusy(false); return; }
    let documento_path: string | undefined;
    if (archivo) {
      documento_path = `${user.id}/${Date.now()}-${archivo.name.replace(/[^\w.\-]/g, "_")}`;
      const up = await sb.storage.from("documentos").upload(documento_path, archivo);
      if (up.error) { setErr("No se pudo subir el documento: " + up.error.message); setBusy(false); return; }
    }
    const recordatorios_extra = extras.filter((x) => /^\d{2}:\d{2}$/.test(x.hora)).slice(0, 5);
    const fila = { ...f, recordatorios_extra, ...(documento_path ? { documento_path } : {}) };
    const res = inicial
      ? await sb.from("citas").update(fila).eq("id", inicial.id).eq("perfil_id", perfilActivoId).select().single()
      : await sb.from("citas").insert({ ...fila, user_id: user.id, perfil_id: perfilActivoId }).select().single();
    if (res.error) { setErr(res.error.message); setBusy(false); return; }
    if (inicial) router.push(`/citas/${inicial.id}`);
    else router.push(`/listo?tipo=cita&id=${res.data.id}`);
  }

  if (inicial && perfilActivoId !== perfilEdicionId) {
    return <Shell titulo="Editar cita" back="/citas">
      <Aviso tono="azul" titulo="El perfil activo cambió" texto="Vuelve a la lista para elegir una cita del perfil seleccionado." />
      <Btn href="/citas">Volver a las citas</Btn>
    </Shell>;
  }

  return (
    <form onSubmit={guardar}>
      <Shell titulo={inicial ? "Editar cita" : "Nueva cita"} back={inicial ? `/citas/${inicial.id}` : "/citas"}
        acciones={<><Btn variant="neutro" href={inicial ? `/citas/${inicial.id}` : "/citas"}>Cancelar</Btn><Btn type="submit" disabled={busy}>{inicial ? "Guardar cambios" : "Guardar cita"}</Btn></>}>
        <Titulo eyebrow="Citas médicas" titulo={inicial ? "Editar cita" : "Registrar cita"} texto="Completa los datos de la consulta." />
        {err && <Aviso tono="rojo" titulo={err} />}
        <div className="grupo form-grid">
          <Campo label="Nombre del médico"><input value={f.medico} onChange={set("medico")} required placeholder="Dra. Irene Vidal" /></Campo>
          <Campo label="Especialidad"><select value={f.especialidad} onChange={set("especialidad")}>{ESPECIALIDADES.map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo label="Institución médica"><input value={f.institucion} onChange={set("institucion")} placeholder="Clínica Los Olivos" /></Campo>
          <Campo label="Dirección"><input value={f.direccion} onChange={set("direccion")} /></Campo>
          <Campo label="Fecha"><input type="date" value={f.fecha} onChange={set("fecha")} required /></Campo>
          <Campo label="Hora"><input type="time" value={f.hora} onChange={set("hora")} required /></Campo>
          <Campo label="Motivo de consulta"><input value={f.motivo} onChange={set("motivo")} placeholder="Revisión anual" /></Campo>
          <Campo label="Observaciones"><input value={f.observaciones} onChange={set("observaciones")} /></Campo>
          <Campo label="Estado"><select value={f.estado} onChange={set("estado")}>{["programada", "confirmada", "realizada", "cancelada"].map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></Campo>
          <Campo label="Aviso principal"><select value={f.recordatorio} onChange={set("recordatorio")}>{RECORDATORIOS.map((x) => <option key={x}>{x}</option>)}</select></Campo>
        </div>
        <div className="grupo extras">
          <div className="extras-cab">
            <div><b>Avisos adicionales</b><p className="sub">Por ejemplo, uno en la mañana y otro unas horas antes de la cita.</p></div>
          </div>
          {extras.map((x, i) => (
            <div className="extra-fila" key={i}>
              <select aria-label={`Día del aviso ${i + 1}`} value={x.dia} onChange={(e) => setExtras(extras.map((y, j) => j === i ? { ...y, dia: Number(e.target.value) as 0 | -1 } : y))}>
                <option value={0}>El día de la cita</option>
                <option value={-1}>El día anterior</option>
              </select>
              <input aria-label={`Hora del aviso ${i + 1}`} type="time" value={x.hora} required onChange={(e) => setExtras(extras.map((y, j) => j === i ? { ...y, hora: e.target.value } : y))} />
              <button type="button" className="btn-icono" aria-label={`Quitar aviso ${i + 1}`} onClick={() => setExtras(extras.filter((_, j) => j !== i))}><Icon name="basura" size={20} /></button>
            </div>
          ))}
          {extras.length < 5 && (
            <Btn variant="secundario" full icon="anadir" onClick={() => setExtras([...extras, { dia: 0, hora: extras.length ? "14:00" : "07:00" }])}>Agregar otro aviso</Btn>
          )}
        </div>
        <Vacio titulo={archivo ? archivo.name : "Sin documentos adjuntos"} texto={archivo ? "Se subirá al guardar." : "Puedes añadir una orden médica."} />
        <label className="btn btn-secundario full" style={{ cursor: "pointer" }}>
          Adjuntar documento
          <input type="file" hidden accept="image/*,application/pdf" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
        </label>
      </Shell>
    </form>
  );
}
