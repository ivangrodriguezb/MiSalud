"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { Shell } from "@/components/Shell";
import { GraficaPresion } from "@/components/Chart";
import { Btn, BtnIcono, Cargando, Fila, Modal, Seccion, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { medicionTexto, type Medicion } from "@/lib/agenda";
import { fechaHora } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

export default function Evolucion() {
  const { perfilActivoId } = usePerfilActivo();
  const [borrar, setBorrar] = useState<Medicion | null>(null);
  const { data, loading, recargar } = useLoad(async (sb) => {
    if (!perfilActivoId) return [];
    return (await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).eq("tipo", "presion").order("medido_en", { ascending: false }).limit(30)).data as Medicion[];
  }, perfilActivoId ?? "sin-perfil");
  const prom = data?.length ? { s: Math.round(data.reduce((a, m) => a + (m.sistolica ?? 0), 0) / data.length), d: Math.round(data.reduce((a, m) => a + (m.diastolica ?? 0), 0) / data.length) } : null;
  return (
    <Shell titulo="Evolución" back="/mi-salud">
      <Titulo eyebrow="Presión arterial" titulo="Tu evolución" texto="Últimas mediciones registradas. Esta información no sustituye una valoración médica." />
      {loading && <Cargando />}
      {data && data.length > 0 ? (
        <>
          <Tarjeta>
            <GraficaPresion datos={data} />
            <div className="leyenda"><span>━ Sistólica</span><span>┅ Diastólica</span></div>
            {prom && <p className="sub">Promedio: <b>{prom.s}/{prom.d} mmHg</b> en {data.length} registros.</p>}
          </Tarjeta>
          <Seccion titulo="Registros"><div className="lista">{data.map((m) => <Fila key={m.id} icono="medicion" titulo={medicionTexto(m)} sub={`${fechaHora(m.medido_en)}${m.sintomas ? " · " + m.sintomas : ""}`}><BtnIcono icon="basura" label="Eliminar medición" peligro onClick={() => setBorrar(m)} /></Fila>)}</div></Seccion>
        </>
      ) : data && <Vacio titulo="Sin mediciones de presión" texto="Registra una para ver tu evolución." icono="medicion" />}
      <Modal abierto={!!borrar} titulo="¿Eliminar esta medición?" texto={borrar ? `${medicionTexto(borrar)} · ${fechaHora(borrar.medido_en)}. Esta acción no se puede deshacer.` : ""} onCerrar={() => setBorrar(null)}>
        <Btn variant="peligro" full icon="basura" onClick={async () => { if (borrar) { await getSupabase().from("mediciones").delete().eq("id", borrar.id).eq("perfil_id", perfilActivoId); setBorrar(null); recargar(); } }}>Sí, eliminar</Btn>
        <Btn variant="neutro" full onClick={() => setBorrar(null)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
