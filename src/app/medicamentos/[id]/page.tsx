"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Fila, Modal, Seccion, Tarjeta } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { dosisDelDia } from "@/lib/agenda";
import { getSupabase } from "@/lib/supabase";
import { hoy } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { perfilActivoId } = usePerfilActivo();
  const { data, recargar } = useAgendaData();
  const [omitir, setOmitir] = useState<string | null>(null);
  const [borrar, setBorrar] = useState(false);
  const med = data?.meds.find((m) => m.id === id);
  if (!data || !med) return <Shell titulo="Detalle de medicamento" back="/medicamentos"><Cargando /></Shell>;
  const dosis = dosisDelDia([med], data.tomas, hoy());
  const pend = dosis.find((d) => d.estado === "pendiente");

  async function marcar(hora: string, estado: "tomada" | "omitida") {
    const sb = getSupabase();
    const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    await sb.from("tomas").upsert({ user_id: user.id, perfil_id: perfilActivoId, medicamento_id: id, fecha: hoy(), hora, estado, registrada_en: new Date().toISOString() }, { onConflict: "medicamento_id,fecha,hora" });
    if (estado === "tomada") router.push(`/listo?tipo=dosis&id=${id}&hora=${hora}`); else { setOmitir(null); recargar(); }
  }
  async function eliminar() { await getSupabase().from("medicamentos").update({ activo: false }).eq("id", id).eq("perfil_id", perfilActivoId); router.replace("/medicamentos"); }

  return (
    <Shell titulo="Detalle de medicamento" back="/medicamentos">
      <Tarjeta>
        <p className="eyebrow">{med.activo ? "Tratamiento activo" : "Archivado"}</p>
        <h1 style={{ fontSize: 28 }}>{med.nombre} · {med.dosis} {med.unidad}</h1>
        <p className="sub">{med.medico ? `${med.medico} · ` : ""}{med.fecha_fin ? `Hasta ${med.fecha_fin}` : "Tratamiento permanente"}</p>
        {med.instrucciones && <p className="sub">{med.instrucciones}</p>}
        {pend && <p style={{ fontWeight: 700 }}>{pend.hora} · Pendiente</p>}
      </Tarjeta>
      {pend && <><Btn full icon="confirmar" onClick={() => marcar(pend.hora, "tomada")}>Marcar como tomada</Btn><Btn full variant="neutro" onClick={() => setOmitir(pend.hora)}>Registrar como omitida</Btn></>}
      <Seccion titulo="Historial de administración"><div className="lista">
        {dosis.map((d) => <Fila key={d.key} titulo={`${d.hora} · Dosis ${d.hora < "12:00" ? "de la mañana" : "de la noche"}`} sub={`${med.nombre} · ${med.dosis} ${med.unidad}`} estado={d.estado === "tomada" ? "✓ Tomada" : d.estado === "omitida" ? "Omitida" : "Pendiente"} />)}
      </div></Seccion>
      <Btn full variant="peligro" onClick={() => setBorrar(true)}>Archivar tratamiento</Btn>
      <Modal abierto={!!omitir} titulo="¿Omitir esta dosis?" texto="Quedará registrada como omitida. Consulta a tu profesional de salud si tienes dudas." onCerrar={() => setOmitir(null)}>
        <Btn variant="peligro" full onClick={() => omitir && marcar(omitir, "omitida")}>Registrar como omitida</Btn><Btn variant="neutro" full onClick={() => setOmitir(null)}>Cancelar</Btn>
      </Modal>
      <Modal abierto={borrar} titulo="¿Archivar tratamiento?" texto="Dejará de aparecer en tus tomas. El historial se conserva." onCerrar={() => setBorrar(false)}>
        <Btn variant="peligro" full onClick={eliminar}>Archivar</Btn><Btn variant="neutro" full onClick={() => setBorrar(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
