"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Cargando, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { usePerfilActivo } from "@/lib/active-profile";

export default function Resultados() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { perfilActivoId } = usePerfilActivo();
  const [f, setF] = useState({ resultados: "", indicaciones: "", estado: "realizada", observaciones: "" });
  const [loadedFor, setLoadedFor] = useState("");
  const [loadError, setLoadError] = useState("");
  const identity = `${id}:${perfilActivoId ?? ""}`;
  useEffect(() => {
    if (!perfilActivoId) return;
    let active = true;
    getSupabase().from("citas").select("resultados,indicaciones,estado,observaciones").eq("id", id).eq("perfil_id", perfilActivoId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setF({ resultados: "", indicaciones: "", estado: "realizada", observaciones: "" });
          setLoadError("No se pudo cargar el registro de esta cita.");
          setLoadedFor(identity);
          return;
        }
        setF({ resultados: data.resultados ?? "", indicaciones: data.indicaciones ?? "", estado: data.estado === "cancelada" ? "realizada" : data.estado, observaciones: data.observaciones ?? "" });
        setLoadError("");
        setLoadedFor(identity);
      }, () => {
        if (!active) return;
        setF({ resultados: "", indicaciones: "", estado: "realizada", observaciones: "" });
        setLoadError("No se pudo cargar el registro de esta cita.");
        setLoadedFor(identity);
      });
    return () => { active = false; };
  }, [id, perfilActivoId, identity]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((current) => ({ ...current, [k]: e.target.value }));
  async function guardar(e: React.FormEvent) { e.preventDefault(); if (!perfilActivoId || loadError) return; await getSupabase().from("citas").update(f).eq("id", id).eq("perfil_id", perfilActivoId); router.push(`/citas/${id}`); }
  if (loadedFor !== identity) return <Shell titulo="Resultados de consulta" back={`/citas/${id}`}><Cargando /></Shell>;
  return (
    <form onSubmit={guardar}>
      <Shell titulo="Resultados de consulta" back={`/citas/${id}`} acciones={<><Btn variant="neutro" href={`/citas/${id}`}>Cancelar</Btn><Btn type="submit" disabled={!!loadError || !perfilActivoId}>Guardar resultados</Btn></>}>
        <Titulo eyebrow="Consulta médica" titulo="Resultados y seguimiento" texto="Guarda lo que tu profesional de salud te indicó." />
        {loadError && <Aviso tono="rojo" titulo={loadError} />}
        <div className="grupo">
          <Campo label="Resultados"><textarea rows={3} value={f.resultados} onChange={set("resultados")} /></Campo>
          <Campo label="Indicaciones del médico"><textarea rows={3} value={f.indicaciones} onChange={set("indicaciones")} /></Campo>
          <Campo label="Estado de la cita"><select value={f.estado} onChange={set("estado")}><option value="programada">Programada</option><option value="confirmada">Confirmada</option><option value="realizada">Realizada</option></select></Campo>
          <Campo label="Observaciones"><textarea rows={2} value={f.observaciones} onChange={set("observaciones")} /></Campo>
        </div>
      </Shell>
    </form>
  );
}
