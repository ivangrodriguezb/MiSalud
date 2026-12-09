"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, BtnIcono, Cargando, Fila, Modal, Seccion, Tarjeta } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { dosisDelDia } from "@/lib/agenda";
import { getSupabase } from "@/lib/supabase";
import { hoy } from "@/lib/format";
import { diasRestantes } from "@/lib/salud-utils";
import { usePerfilActivo } from "@/lib/active-profile";
import { CompartirRecordatorio } from "@/components/CompartirRecordatorio";
import { desdeMedicamento } from "@/lib/compartir";

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { perfilActivoId, perfilActivo } = usePerfilActivo();
  const { data, recargar } = useAgendaData();
  const [omitir, setOmitir] = useState<string | null>(null);
  const [borrar, setBorrar] = useState(false);
  const [borrarDef, setBorrarDef] = useState(false);
  const med = data?.meds.find((m) => m.id === id);
  if (!data || !med) return <Shell titulo="Detalle de medicamento" back="/medicamentos"><Cargando /></Shell>;
  const dosis = dosisDelDia([med], data.tomas, hoy());
  const pend = dosis.find((d) => d.estado === "pendiente");

  async function marcar(hora: string, estado: "tomada" | "omitida") {
    const sb = getSupabase();
    const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    const previa = dosis.find((x) => x.hora === hora)?.estado;
    await sb.from("tomas").upsert({ user_id: user.id, perfil_id: perfilActivoId, medicamento_id: id, fecha: hoy(), hora, estado, registrada_en: new Date().toISOString() }, { onConflict: "medicamento_id,fecha,hora" });
    if (estado === "tomada" && previa !== "tomada" && med && med.cantidad != null && med.cantidad > 0) {
      await sb.from("medicamentos").update({ cantidad: med.cantidad - 1 }).eq("id", id).eq("perfil_id", perfilActivoId);
    }
    if (estado === "tomada") router.push(`/listo?tipo=dosis&id=${id}&hora=${hora}`); else { setOmitir(null); recargar(); }
  }
  async function deshacer(hora: string) {
    const sb = getSupabase();
    const previa = dosis.find((x) => x.hora === hora)?.estado;
    await sb.from("tomas").delete().eq("medicamento_id", id).eq("fecha", hoy()).eq("hora", hora).eq("perfil_id", perfilActivoId);
    if (previa === "tomada" && med && med.cantidad != null) await sb.from("medicamentos").update({ cantidad: med.cantidad + 1 }).eq("id", id).eq("perfil_id", perfilActivoId);
    recargar();
  }
  async function eliminarDefinitivo() { await getSupabase().from("medicamentos").delete().eq("id", id).eq("perfil_id", perfilActivoId); router.replace("/medicamentos"); }
  async function eliminar() { await getSupabase().from("medicamentos").update({ activo: false }).eq("id", id).eq("perfil_id", perfilActivoId); router.replace("/medicamentos"); }

  return (
    <Shell titulo="Detalle de medicamento" back="/medicamentos">
      <Tarjeta>
        <p className="eyebrow">{med.activo ? "Tratamiento activo" : "Archivado"}</p>
        <h1 style={{ fontSize: 28 }}>{med.nombre} · {med.dosis} {med.unidad}</h1>
        <p className="sub">{med.medico ? `${med.medico} · ` : ""}{med.fecha_fin ? `Hasta ${med.fecha_fin}` : "Tratamiento permanente"}</p>
        {med.instrucciones && <p className="sub">{med.instrucciones}</p>}
        {med.cantidad != null && <p className={`sub${(diasRestantes(med) ?? 99) <= 7 ? " texto-alerta" : ""}`}>Quedan <b>{med.cantidad}</b> unidades · alcanzan para unos {diasRestantes(med)} días</p>}
        {pend && <p style={{ fontWeight: 700 }}>{pend.hora} · Pendiente</p>}
      </Tarjeta>
      {pend && <><Btn full icon="confirmar" onClick={() => marcar(pend.hora, "tomada")}>Marcar como tomada</Btn><Btn full variant="neutro" onClick={() => setOmitir(pend.hora)}>Registrar como omitida</Btn></>}
      {med.activo && (med.horarios ?? []).length > 0 && <CompartirRecordatorio rec={desdeMedicamento(med, perfilActivo?.nombre)} />}
      <Seccion titulo="Historial de administración"><div className="lista">
        {dosis.map((d) => <Fila key={d.key} icono="dosis" titulo={`${d.hora} · Dosis ${d.hora < "12:00" ? "de la mañana" : d.hora < "18:00" ? "de la tarde" : "de la noche"}`} sub={`${med.nombre} · ${med.dosis} ${med.unidad}`} estado={d.estado === "tomada" ? "Tomada" : d.estado === "omitida" ? "Omitida" : "Pendiente"}>{d.estado !== "pendiente" && <BtnIcono icon="deshacer" label="Deshacer: volver a pendiente" onClick={() => deshacer(d.hora)} />}</Fila>)}
      </div></Seccion>
      <div className="grupo grid2"><Btn full variant="secundario" onClick={() => setBorrar(true)}>Archivar tratamiento</Btn><Btn full variant="peligro" icon="basura" onClick={() => setBorrarDef(true)}>Eliminar definitivamente</Btn></div>
      <Modal abierto={!!omitir} titulo="¿Omitir esta dosis?" texto="Quedará registrada como omitida. Consulta a tu profesional de salud si tienes dudas." onCerrar={() => setOmitir(null)}>
        <Btn variant="peligro" full onClick={() => omitir && marcar(omitir, "omitida")}>Registrar como omitida</Btn><Btn variant="neutro" full onClick={() => setOmitir(null)}>Cancelar</Btn>
      </Modal>
      <Modal abierto={borrarDef} titulo="¿Eliminar este medicamento?" texto="Se borrará el tratamiento y todo su historial de tomas. Esta acción no se puede deshacer. Si solo lo dejaste de tomar, mejor archívalo." onCerrar={() => setBorrarDef(false)}>
        <Btn variant="peligro" full icon="basura" onClick={eliminarDefinitivo}>Sí, eliminar todo</Btn><Btn variant="neutro" full onClick={() => setBorrarDef(false)}>Cancelar</Btn>
      </Modal>
      <Modal abierto={borrar} titulo="¿Archivar tratamiento?" texto="Dejará de aparecer en tus tomas. El historial se conserva." onCerrar={() => setBorrar(false)}>
        <Btn variant="peligro" full onClick={eliminar}>Archivar</Btn><Btn variant="neutro" full onClick={() => setBorrar(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
