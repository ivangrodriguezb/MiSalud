"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { getSupabase } from "@/lib/supabase";
import { usePerfilActivo } from "@/lib/active-profile";
import { Icon } from "@/components/Icon";
import { Aviso, Btn, Cargando, ErrorMsg, Fila, Seccion, Titulo, Vacio } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { dosisDelDia } from "@/lib/agenda";
import { diaLargo, hoy, parse, hhmm } from "@/lib/format";

export default function Medicamentos() {
  const { data, loading, error, recargar } = useAgendaData();
  const { perfilActivoId } = usePerfilActivo();
  const [marcando, setMarcando] = useState(false);
  const [aviso, setAviso] = useState("");
  const dosis = data ? dosisDelDia(data.meds, data.tomas, hoy()) : [];
  const d = parse(hoy());
  const activos = data?.meds.filter((m) => m.activo) ?? [];
  const bajos = activos.filter((m) => m.cantidad != null && m.cantidad <= 20);
  const siguiente = dosis.find((x) => x.estado === "pendiente");
  async function marcarSiguiente() {
    if (!siguiente || !perfilActivoId) return;
    setMarcando(true); setAviso("");
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user) { setMarcando(false); return; }
    const { error } = await sb.from("tomas").upsert({ user_id: user.id, perfil_id: perfilActivoId, medicamento_id: siguiente.med.id, fecha: hoy(), hora: siguiente.hora, estado: "tomada", registrada_en: new Date().toISOString() }, { onConflict: "medicamento_id,fecha,hora" });
    setMarcando(false);
    setAviso(error ? "No pudimos registrar la toma. Inténtalo de nuevo." : `Listo: dosis de las ${siguiente.hora} marcada como tomada.`);
    if (!error) void recargar();
  }
  const franja = (h: string) => (h < "12:00" ? "de la mañana" : h < "18:00" ? "de la tarde" : "de la noche");
  return (
    <Shell titulo="Medicamentos">
      <Titulo eyebrow="Seguimiento diario" titulo="Medicamentos" texto="Organiza tus tomas de hoy y tus tratamientos." accion={<Btn href="/medicamentos/nuevo" icon="anadir">Nuevo medicamento</Btn>} principal />
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}
      <Seccion titulo={`Hoy · ${diaLargo(d)} ${d.getDate()}`}><div className="lista">
        {dosis.map((x) => <Fila key={x.key} icono="dosis" href={`/medicamentos/${x.med.id}`} titulo={`${x.hora} · Dosis ${franja(x.hora)}`} sub={`${x.med.nombre} · ${x.med.dosis ?? ""} ${x.med.unidad}`} estado={x.estado === "tomada" ? "Tomada" : x.estado === "omitida" ? "Omitida" : "Pendiente"} />)}
        {data && !dosis.length && <Vacio titulo="Sin tomas programadas hoy" icono="dosis" />}
      </div>
        {siguiente && <Btn variant="secundario" full icon="confirmar" onClick={marcarSiguiente} disabled={marcando}>{marcando ? "Guardando…" : `Marcar dosis de las ${siguiente.hora} como tomada`}</Btn>}
        {aviso && <Aviso tono={aviso.startsWith("Listo") ? "verde" : "rojo"} titulo={aviso} />}
      </Seccion>
      <Seccion titulo="Tratamientos activos"><div className="lista">
        {activos.map((m) => <Fila key={m.id} icono="dosis" href={`/medicamentos/${m.id}`} titulo={`${m.nombre} · ${m.dosis ?? ""} ${m.unidad}`} sub={`${m.frecuencia} · ${(m.horarios ?? []).map(hhmm).join(" y ")}`} estado={m.fecha_fin ? "Temporal" : "Permanente"} />)}
      </div></Seccion>
      {bajos[0] && <section className="tarjeta recordatorio aviso-existencias"><Icon name="aviso" /><div><strong>Revisa tus existencias</strong><span>Quedan {bajos[0].cantidad} unidades registradas de {bajos[0].nombre}. Pide la fórmula a tiempo para no quedarte sin medicamento.</span></div></section>}
    </Shell>
  );
}
