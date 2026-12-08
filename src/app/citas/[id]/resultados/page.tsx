"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, Campo, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";

export default function Resultados() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [f, setF] = useState({ resultados: "", indicaciones: "", estado: "realizada", observaciones: "" });
  useEffect(() => { getSupabase().from("citas").select("resultados,indicaciones,estado,observaciones").eq("id", id).single().then(({ data }) => data && setF({ resultados: data.resultados ?? "", indicaciones: data.indicaciones ?? "", estado: data.estado === "cancelada" ? "realizada" : data.estado, observaciones: data.observaciones ?? "" })); }, [id]);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });
  async function guardar(e: React.FormEvent) { e.preventDefault(); await getSupabase().from("citas").update(f).eq("id", id); router.push(`/citas/${id}`); }
  return (
    <form onSubmit={guardar}>
      <Shell titulo="Resultados de consulta" back={`/citas/${id}`} acciones={<><Btn variant="neutro" href={`/citas/${id}`}>Cancelar</Btn><Btn type="submit">Guardar resultados</Btn></>}>
        <Titulo eyebrow="Consulta médica" titulo="Resultados y seguimiento" texto="Guarda lo que tu profesional de salud te indicó." />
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
