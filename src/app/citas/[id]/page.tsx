"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { descargarIcs, enlaceGoogleCalendar } from "@/lib/calendario-export";
import { Badge, Btn, Cargando, Modal, Tarjeta, tonoEstado } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { cuando, estadoCita } from "@/lib/format";
import type { Cita } from "@/lib/agenda";
import { usePerfilActivo } from "@/lib/active-profile";
import { CompartirRecordatorio } from "@/components/CompartirRecordatorio";
import { desdeCita } from "@/lib/compartir";

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { perfilActivoId, perfilActivo } = usePerfilActivo();
  const [modal, setModal] = useState(false);
  const { data: c, recargar } = useLoad(async (sb) => {
    if (!perfilActivoId) return null;
    return (await sb.from("citas").select("*").eq("id", id).eq("perfil_id", perfilActivoId).maybeSingle()).data as Cita | null;
  }, `${id}:${perfilActivoId ?? ""}`);
  if (!c) return <Shell titulo="Detalle de cita" back="/citas"><Cargando /></Shell>;

  async function eliminar() { await getSupabase().from("citas").delete().eq("id", id).eq("perfil_id", perfilActivoId); router.replace("/citas"); }
  async function confirmar() { await getSupabase().from("citas").update({ estado: "confirmada" }).eq("id", id).eq("perfil_id", perfilActivoId); recargar(); }
  async function verDoc() {
    const documentoPath = c?.documento_path;
    if (!documentoPath) return;
    const { data } = await getSupabase().storage.from("documentos").createSignedUrl(documentoPath, 120);
    if (data) window.open(data.signedUrl, "_blank");
  }
  return (
    <Shell titulo="Detalle de cita" back="/citas">
      <Tarjeta>
        <p className="eyebrow">{cuando(c.fecha, c.hora).toUpperCase()}</p>
        <h1 style={{ fontSize: 28 }}>{c.motivo || "Cita médica"}</h1>
        <p className="sub">{c.medico}{c.especialidad ? ` · ${c.especialidad}` : ""}</p>
        {c.institucion && <p className="sub">{c.institucion}{c.direccion ? ` · ${c.direccion}` : ""}</p>}
        <div><Badge tono={tonoEstado(estadoCita[c.estado])}>{estadoCita[c.estado]}</Badge></div>
        <p className="sub">Aviso principal: {c.recordatorio}</p>
        {(c.recordatorios_extra ?? []).length > 0 && (
          <p className="sub">Avisos adicionales: {(c.recordatorios_extra ?? []).map((x) => `${x.dia === -1 ? "el día anterior" : "el mismo día"} a las ${x.hora}`).join(" · ")}</p>
        )}
        {c.observaciones && <p className="sub">Observaciones: {c.observaciones}</p>}
        {c.documento_path && <Btn variant="secundario" icon="documento" onClick={verDoc}>Ver documento adjunto</Btn>}
      </Tarjeta>
      {c.estado === "programada" && <Btn variant="neutro" full onClick={confirmar} icon="confirmar">Confirmar asistencia</Btn>}
      <CompartirRecordatorio rec={desdeCita(c, perfilActivo?.nombre)} />
      <a className="btn btn-secundario full" href={enlaceGoogleCalendar(c)} target="_blank" rel="noopener noreferrer">Agregar a Google Calendar</a>
      <Btn variant="neutro" full icon="cita" onClick={() => descargarIcs([c], "cita-mi-salud.ics")}>Descargar para iPhone u Outlook</Btn>
      <Btn variant="secundario" full href={`/citas/${id}/editar`}>Editar o reprogramar</Btn>
      <Btn variant="secundario" full href={`/citas/${id}/resultados`}>Registrar resultados</Btn>
      <Btn variant="peligro" full onClick={() => setModal(true)}>Eliminar cita</Btn>
      <Modal abierto={modal} titulo="¿Eliminar esta cita?" texto="Se borrará de tu agenda y no podrás recuperarla." onCerrar={() => setModal(false)}>
        <Btn variant="peligro" full onClick={eliminar}>Sí, eliminar</Btn>
        <Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
