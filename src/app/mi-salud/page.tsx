"use client";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Seccion, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { INDICADORES, medicionTexto, type Medicion } from "@/lib/agenda";
import { fechaHora } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

export default function MiSalud() {
  const { perfilActivoId } = usePerfilActivo();
  const { data, loading, error } = useLoad(async (sb) => {
    if (!perfilActivoId) return [];
    const { data, error } = await sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId).order("medido_en", { ascending: false }).limit(60);
    if (error) throw new Error(error.message);
    return data as Medicion[];
  }, perfilActivoId ?? "sin-perfil");
  const ultimas = Object.keys(INDICADORES).map((t) => data?.find((m) => m.tipo === t)).filter(Boolean) as Medicion[];
  return (
    <Shell titulo="Mi salud">
      <Titulo eyebrow="Registros personales" titulo="Mi salud" texto="Mediciones, evolución e historial en un solo lugar." accion={<Btn href="/mi-salud/nueva" icon="anadir">Nueva medición</Btn>} />
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}
      <Seccion titulo="Últimos valores"><div className="lista grid3">
        {ultimas.map((m) => <Fila key={m.id} href="/mi-salud/evolucion" titulo={INDICADORES[m.tipo].nombre} sub={`${medicionTexto(m)} · ${fechaHora(m.medido_en)}`} />)}
        {data && !ultimas.length && <Vacio titulo="Aún no hay mediciones" texto="Registra tu primera medición." icono="medicion" />}
      </div></Seccion>
      <div className="grupo grid2">
        <Btn variant="secundario" href="/mi-salud/evolucion" icon="medicion">Ver evolución</Btn>
        <Btn variant="secundario" href="/historial" icon="documento">Historial médico</Btn>
      </div>
    </Shell>
  );
}
