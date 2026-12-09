"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Fila, Modal, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { fechaHora } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

type Notificacion = { id: string; enlace: string | null; titulo: string; detalle: string | null; programada_para: string; leida: boolean };
export default function Avisos() {
  const { perfilActivoId } = usePerfilActivo();
  const { data, recargar } = useLoad(async (sb) => {
    if (!perfilActivoId) return [];
    return (await sb.from("notificaciones").select("*").eq("perfil_id", perfilActivoId).order("programada_para", { ascending: false }).limit(50)).data as Notificacion[] | null;
  }, perfilActivoId ?? "sin-perfil");
  const [modal, setModal] = useState(false);
  async function simular() {
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user || !perfilActivoId) return;
    await sb.from("notificaciones").insert({ user_id: user.id, perfil_id: perfilActivoId, titulo: "Recordatorio de prueba", detalle: "Así se verá un aviso en tu cuenta", enlace: "/" });
    setModal(false); recargar();
  }
  async function leer(id: string) { await getSupabase().from("notificaciones").update({ leida: true }).eq("id", id).eq("perfil_id", perfilActivoId); recargar(); }
  return (
    <Shell titulo="Avisos" back="/">
      <Titulo eyebrow="Recordatorios" titulo="Avisos" texto="Tus recordatorios más recientes." accion={<Btn variant="secundario" onClick={() => setModal(true)}>Simular aviso</Btn>} />
      {!data && <Cargando />}
      <div className="lista">
        {data?.map((n) => <Fila key={n.id} href={n.enlace || undefined} titulo={n.titulo} sub={`${n.detalle ?? ""} · ${fechaHora(n.programada_para)}`} estado={n.leida ? undefined : "Nuevo"}>{!n.leida && <button className="btn btn-neutro" onClick={(e) => { e.preventDefault(); leer(n.id); }}>Leído</button>}</Fila>)}
        {data && !data.length && <Vacio titulo="No tienes avisos" icono="aviso" />}
      </div>
      <Modal abierto={modal} titulo="Simular recepción de aviso" texto="Creará un aviso de prueba en tu cuenta. Las notificaciones push del dispositivo se activan al empaquetar la app móvil." onCerrar={() => setModal(false)}>
        <Btn full onClick={simular}>Crear aviso</Btn><Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
