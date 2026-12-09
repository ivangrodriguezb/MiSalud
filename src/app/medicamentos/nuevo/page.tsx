"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { hoy } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

const FREC: Record<string, string[]> = { "Diaria · 1 dosis": ["21:00"], "Diaria · 2 dosis": ["08:00", "20:00"], "Diaria · 3 dosis": ["08:00", "14:00", "20:00"] };
const RECS = ["En el momento", "5 minutos antes", "15 minutos antes", "30 minutos antes"];

export default function Nuevo() {
  const router = useRouter();
  const { perfilActivoId } = usePerfilActivo();
  const [f, setF] = useState({ nombre: "", dosis: "", unidad: "mg", frecuencia: "Diaria · 1 dosis", horarios: "21:00", fecha_inicio: hoy(), fecha_fin: "", medico: "", cantidad: "", instrucciones: "", observaciones: "", recordatorio: "En el momento" });
  const [foto, setFoto] = useState<File | null>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((current) => ({ ...current, [k]: e.target.value }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const sb = getSupabase();
    const { data: { user } } = await sb.auth.getUser();
    if (!user || !perfilActivoId) { setErr("Selecciona un perfil antes de guardar."); setBusy(false); return; }
    let foto_path: string | undefined;
    if (foto) {
      foto_path = `${user.id}/${Date.now()}-${foto.name.replace(/[^\w.\-]/g, "_")}`;
      const up = await sb.storage.from("documentos").upload(foto_path, foto);
      if (up.error) { setErr(up.error.message); setBusy(false); return; }
    }
    const horarios = f.horarios.split(/[,\s]+/).filter((h) => /^\d{1,2}:\d{2}$/.test(h)).map((h) => h.padStart(5, "0"));
    if (!horarios.length) { setErr("Indica al menos un horario, por ejemplo 08:00, 20:00."); setBusy(false); return; }
    const { data, error } = await sb.from("medicamentos").insert({
      user_id: user.id, perfil_id: perfilActivoId, nombre: f.nombre, dosis: f.dosis ? Number(f.dosis) : null, unidad: f.unidad, frecuencia: f.frecuencia, horarios,
      fecha_inicio: f.fecha_inicio, fecha_fin: f.fecha_fin || null, medico: f.medico || null, cantidad: f.cantidad ? Number(f.cantidad) : null,
      instrucciones: f.instrucciones || null, observaciones: f.observaciones || null, recordatorio: f.recordatorio, foto_path,
    }).select().single();
    if (error) { setErr(error.message); setBusy(false); return; }
    router.push(`/listo?tipo=medicamento&id=${data.id}`);
  }
  return (
    <form onSubmit={guardar}>
      <Shell titulo="Nuevo medicamento" back="/medicamentos" acciones={<><Btn variant="neutro" href="/medicamentos">Cancelar</Btn><Btn type="submit" disabled={busy}>Programar medicamento</Btn></>}>
        <Titulo eyebrow="Tratamientos" titulo="Programar medicamento" texto="Registra las indicaciones de tu profesional de salud." />
        {err && <Aviso tono="rojo" titulo={err} />}
        <div className="grupo form-grid">
          <Campo label="Nombre del medicamento"><input value={f.nombre} onChange={set("nombre")} required placeholder="Atorvastatina" /></Campo>
          <Campo label="Dosis"><input type="number" step="any" value={f.dosis} onChange={set("dosis")} placeholder="10" /></Campo>
          <Campo label="Unidad de medida"><select value={f.unidad} onChange={set("unidad")}>{["mg", "ml", "g", "mcg", "UI", "gotas", "comprimidos"].map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo label="Frecuencia"><select value={f.frecuencia} onChange={(e) => setF({ ...f, frecuencia: e.target.value, horarios: FREC[e.target.value].join(", ") })}>{Object.keys(FREC).map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo label="Horarios (HH:MM separados por coma)"><input value={f.horarios} onChange={set("horarios")} placeholder="08:00, 20:00" /></Campo>
          <Campo label="Fecha de inicio"><input type="date" value={f.fecha_inicio} onChange={set("fecha_inicio")} required /></Campo>
          <Campo label="Fecha de finalización (vacío = permanente)"><input type="date" value={f.fecha_fin} onChange={set("fecha_fin")} /></Campo>
          <Campo label="Médico que lo formuló"><input value={f.medico} onChange={set("medico")} /></Campo>
          <Campo label="Cantidad disponible"><input type="number" value={f.cantidad} onChange={set("cantidad")} placeholder="30" /></Campo>
          <Campo label="Instrucciones especiales"><input value={f.instrucciones} onChange={set("instrucciones")} placeholder="Seguir indicación médica" /></Campo>
          <Campo label="Observaciones"><input value={f.observaciones} onChange={set("observaciones")} /></Campo>
          <Campo label="Recordatorio"><select value={f.recordatorio} onChange={set("recordatorio")}>{RECS.map((x) => <option key={x}>{x}</option>)}</select></Campo>
        </div>
        <label className="btn btn-secundario full" style={{ cursor: "pointer" }}>{foto ? foto.name : "Añadir foto"}<input type="file" hidden accept="image/*" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} /></label>
      </Shell>
    </form>
  );
}
