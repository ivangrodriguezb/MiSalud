"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { INDICADORES } from "@/lib/agenda";
import { toLocalInput } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

export default function Nueva() {
  const router = useRouter();
  const { perfilActivoId } = usePerfilActivo();
  const [f, setF] = useState({ tipo: "presion", sistolica: "", diastolica: "", valor: "", medido_en: toLocalInput(), sintomas: "", observaciones: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((current) => ({ ...current, [k]: e.target.value }));
  async function guardar(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const pres = f.tipo === "presion";
    const rango = (n: number, a: number, b: number) => n >= a && n <= b;
    if (pres ? !(rango(+f.sistolica, 50, 300) && rango(+f.diastolica, 30, 200)) : !(f.valor !== "" && +f.valor > 0)) { setErr("Revisa los valores: parecen fuera de un rango posible."); return; }
    setBusy(true);
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user || !perfilActivoId) { setErr("Selecciona un perfil antes de guardar."); setBusy(false); return; }
    const { data, error } = await sb.from("mediciones").insert({
      user_id: user.id, perfil_id: perfilActivoId, tipo: f.tipo, sistolica: pres ? +f.sistolica : null, diastolica: pres ? +f.diastolica : null,
      valor: pres ? null : +f.valor, unidad: INDICADORES[f.tipo].unidad, medido_en: new Date(f.medido_en).toISOString(),
      sintomas: f.sintomas || null, observaciones: f.observaciones || null,
    }).select().single();
    if (error) { setErr(error.message); setBusy(false); return; }
    router.push(`/listo?tipo=medicion&id=${data.id}`);
  }
  return (
    <form onSubmit={guardar}>
      <Shell titulo="Nueva medición" back="/mi-salud" acciones={<><Btn variant="neutro" href="/mi-salud">Cancelar</Btn><Btn type="submit" disabled={busy}>Guardar medición</Btn></>}>
        <Titulo eyebrow="Registros personales" titulo="Registrar medición" texto="Anota el valor tal como lo muestra tu equipo de medición." />
        {err && <Aviso tono="rojo" titulo={err} />}
        <div className="grupo form-grid">
          <Campo label="Indicador"><select value={f.tipo} onChange={set("tipo")}>{Object.entries(INDICADORES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}</select></Campo>
          <Campo label="Fecha y hora"><input type="datetime-local" value={f.medido_en} onChange={set("medido_en")} required /></Campo>
          {f.tipo === "presion" ? (<>
            <Campo label="Sistólica (mmHg)"><input type="number" inputMode="numeric" value={f.sistolica} onChange={set("sistolica")} required placeholder="124" /></Campo>
            <Campo label="Diastólica (mmHg)"><input type="number" inputMode="numeric" value={f.diastolica} onChange={set("diastolica")} required placeholder="80" /></Campo>
          </>) : <Campo label={`Valor (${INDICADORES[f.tipo].unidad})`}><input type="number" step="any" inputMode="decimal" value={f.valor} onChange={set("valor")} required /></Campo>}
          <Campo label="Síntomas (opcional)"><input value={f.sintomas} onChange={set("sintomas")} /></Campo>
          <Campo label="Observaciones (opcional)"><input value={f.observaciones} onChange={set("observaciones")} /></Campo>
        </div>
      </Shell>
    </form>
  );
}
