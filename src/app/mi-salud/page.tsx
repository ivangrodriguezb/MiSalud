"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { Shell } from "@/components/Shell";
import { Btn, BtnIcono, Cargando, ErrorMsg, Fila, Modal, Seccion, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { INDICADORES, medicionTexto, type Medicion } from "@/lib/agenda";
import { fechaHora } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

export default function MiSalud() {
  const { perfilActivoId } = usePerfilActivo();
  const [borrar, setBorrar] = useState<Medicion | null>(null);
  const { data, loading, error, recargar } = useLoad(async (sb) => {
    if (!perfilActivoId) return [];
    const { data, error } = await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).order("medido_en", { ascending: false }).limit(60);
    if (error) throw new Error(error.message);
    return data as Medicion[];
  }, perfilActivoId ?? "sin-perfil");
  const ultimas = Object.keys(INDICADORES).map((t) => data?.find((m) => m.tipo === t)).filter(Boolean) as Medicion[];
  return (
    <Shell titulo="Mi salud">
      <Titulo eyebrow="Registros personales" titulo="Mi salud" texto="Consulta tus mediciones y registra nuevas." accion={<Btn href="/mi-salud/nueva" icon="anadir">Registrar medición</Btn>} principal />
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}
      <Seccion titulo="Últimos valores"><div className="lista grid3">
        {ultimas.map((m) => <Fila key={m.id} icono="medicion" href="/mi-salud/evolucion" titulo={INDICADORES[m.tipo].nombre} sub={`${medicionTexto(m)} · ${fechaHora(m.medido_en)}`} />)}
        {data && !ultimas.length && <Vacio titulo="Aún no hay mediciones" texto="Registra tu primera medición." icono="medicion" />}
      </div></Seccion>
      {data && data.length > 0 && (
        <Seccion titulo="Registros recientes"><div className="lista">
          {data.slice(0, 10).map((m) => <Fila key={m.id} icono="medicion" titulo={`${INDICADORES[m.tipo]?.nombre ?? m.tipo} · ${medicionTexto(m)}`} sub={fechaHora(m.medido_en)}><BtnIcono icon="basura" label="Eliminar medición" peligro onClick={() => setBorrar(m)} /></Fila>)}
        </div></Seccion>
      )}
      <Modal abierto={!!borrar} titulo="¿Eliminar esta medición?" texto={borrar ? `${medicionTexto(borrar)} · ${fechaHora(borrar.medido_en)}. Esta acción no se puede deshacer.` : ""} onCerrar={() => setBorrar(null)}>
        <Btn variant="peligro" full icon="basura" onClick={async () => { if (borrar) { await getSupabase().from("mediciones").delete().eq("id", borrar.id).eq("perfil_id", perfilActivoId); setBorrar(null); recargar(); } }}>Sí, eliminar</Btn>
        <Btn variant="neutro" full onClick={() => setBorrar(null)}>Cancelar</Btn>
      </Modal>
      <div className="grupo grid2">
        <Btn variant="secundario" href="/mi-salud/evolucion" icon="medicion">Ver evolución</Btn>
        <Btn variant="secundario" href="/resumen" icon="documento">Resumen para el médico</Btn>
        <Btn variant="secundario" href="/historial" icon="documento">Abrir historial médico</Btn>
      </div>
    </Shell>
  );
}
