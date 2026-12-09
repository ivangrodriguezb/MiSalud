"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Btn, BtnIcono, Cargando, Fila, Modal, Titulo, Vacio } from "@/components/ui";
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
  const [borrarTodos, setBorrarTodos] = useState(false);
  async function simular() {
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user || !perfilActivoId) return;
    await sb.from("notificaciones").insert({ user_id: user.id, perfil_id: perfilActivoId, titulo: "Recordatorio de prueba", detalle: "Así se verá un aviso en tu cuenta", enlace: "/app" });
    setModal(false); recargar();
  }
  async function eliminar(id: string) { await getSupabase().from("notificaciones").delete().eq("id", id).eq("perfil_id", perfilActivoId); recargar(); }
  async function eliminarTodos() { if (!perfilActivoId) return; await getSupabase().from("notificaciones").delete().eq("perfil_id", perfilActivoId); setBorrarTodos(false); recargar(); }
  async function leer(id: string) { await getSupabase().from("notificaciones").update({ leida: true }).eq("id", id).eq("perfil_id", perfilActivoId); recargar(); }
  return (
    <Shell titulo="Avisos" back="/app">
      <Titulo eyebrow="Recordatorios" titulo="Avisos" texto="Tus recordatorios más recientes." accion={<Btn variant="secundario" icon="aviso" onClick={() => setModal(true)}>Aviso de prueba</Btn>} />
      {!data && <Cargando />}
      <div className="lista">
        {data?.map((n) => <Fila key={n.id} icono="aviso" href={n.enlace || undefined} titulo={n.titulo} sub={`${n.detalle ?? ""} · ${fechaHora(n.programada_para)}`} estado={n.leida ? undefined : "Nuevo"}>{!n.leida && <BtnIcono icon="confirmar" label="Marcar como leído" onClick={() => leer(n.id)} />}<BtnIcono icon="basura" label="Eliminar aviso" peligro onClick={() => eliminar(n.id)} /></Fila>)}
        {data && !data.length && <Vacio titulo="No tienes avisos" icono="aviso" />}
      </div>
      {data && data.length > 1 && <Btn variant="peligro" full icon="basura" onClick={() => setBorrarTodos(true)}>Borrar todos los avisos</Btn>}
      <Modal abierto={borrarTodos} titulo="¿Borrar todos los avisos?" texto="Se eliminarán los avisos de este perfil. Tus citas y medicamentos no se tocan." onCerrar={() => setBorrarTodos(false)}>
        <Btn variant="peligro" full onClick={eliminarTodos}>Sí, borrar todos</Btn><Btn variant="neutro" full onClick={() => setBorrarTodos(false)}>Cancelar</Btn>
      </Modal>
      <Modal abierto={modal} titulo="Crear un aviso de prueba" texto="Se creará un aviso de ejemplo en esta lista para que veas cómo se ven. Para recibir avisos en el celular, actívalos en Perfil → Preferencias de notificaciones." onCerrar={() => setModal(false)}>
        <Btn full onClick={simular}>Crear aviso</Btn><Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
