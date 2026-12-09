"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Cargando, Fila, Modal, Seccion, Tarjeta, Titulo } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { estadoCita, fechaCorta } from "@/lib/format";
import type { Cita, Medicamento } from "@/lib/agenda";
import { usePerfilActivo } from "@/lib/active-profile";

type PerfilHistorial = { alergias: string | null; condiciones: string | null; cirugias: string | null };

export default function Historial() {
  const { perfilActivoId } = usePerfilActivo();
  const { data } = useLoad(async (sb) => {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error("Inicia sesión para consultar tu historial.");
    if (!perfilActivoId) return { p: null, c: [], m: [] };
    const [p, c, m] = await Promise.all([
      sb.from("perfiles_familiares").select("alergias,condiciones,cirugias").eq("id", perfilActivoId).single(),
      sb.from("citas").select("*").eq("perfil_id", perfilActivoId).order("fecha", { ascending: false }),
      sb.from("medicamentos").select("*").eq("perfil_id", perfilActivoId),
    ]);
    const error = p.error || c.error || m.error;
    if (error) throw new Error(error.message);
    return { p: p.data as PerfilHistorial, c: (c.data ?? []) as Cita[], m: (m.data ?? []) as Medicamento[] };
  }, perfilActivoId ?? "sin-perfil");
  const [modal, setModal] = useState(false); const [pass, setPass] = useState(""); const [msg, setMsg] = useState("");
  if (!data) return <Shell titulo="Historial médico" back="/mi-salud"><Cargando /></Shell>;

  async function exportar() {
    setMsg("");
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user?.email || !perfilActivoId) { setMsg("No se pudo confirmar la cuenta activa."); return; }
    const { error } = await sb.auth.signInWithPassword({ email: user.email, password: pass });
    if (error) { setMsg("Contraseña incorrecta."); return; }
    const perfil = await sb.from("perfiles_familiares").select("*").eq("id", perfilActivoId).single();
    const [citas, medicamentos, tomas, mediciones, eventos] = await Promise.all([
      sb.from("citas").select("*").eq("perfil_id", perfilActivoId),
      sb.from("medicamentos").select("*").eq("perfil_id", perfilActivoId),
      sb.from("tomas").select("*").eq("perfil_id", perfilActivoId),
      sb.from("mediciones").select("*").eq("perfil_id", perfilActivoId),
      sb.from("eventos").select("*").eq("perfil_id", perfilActivoId),
    ]);
    const failed = [perfil, citas, medicamentos, tomas, mediciones, eventos].find((result) => result.error);
    if (failed?.error) { setMsg("No se pudo preparar la exportación. Inténtalo de nuevo."); return; }
    const out = { perfil: perfil.data, citas: citas.data, medicamentos: medicamentos.data, tomas: tomas.data, mediciones: mediciones.data, eventos: eventos.data };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mi-salud-historial.json"; a.click(); URL.revokeObjectURL(a.href);
    setModal(false); setPass("");
  }
  const { p } = data;
  return (
    <Shell titulo="Historial médico" back="/mi-salud">
      <Titulo eyebrow="Resumen clínico" titulo="Historial médico" texto="Información que has registrado. No sustituye tu historia clínica oficial." accion={<Btn variant="secundario" onClick={() => setModal(true)}>Exportar</Btn>} />
      <Tarjeta><strong>Alergias</strong><span className="sub">{p?.alergias || "Sin registrar"}</span><strong>Condiciones</strong><span className="sub">{p?.condiciones || "Sin registrar"}</span><strong>Cirugías</strong><span className="sub">{p?.cirugias || "Sin registrar"}</span></Tarjeta>
      <Seccion titulo="Consultas"><div className="lista">{data.c.map((c) => <Fila key={c.id} icono="cita" href={`/citas/${c.id}`} titulo={c.motivo || "Cita médica"} sub={`${fechaCorta(c.fecha)} · ${c.medico}`} estado={estadoCita[c.estado]} />)}</div></Seccion>
      <Seccion titulo="Tratamientos"><div className="lista">{data.m.map((m) => <Fila key={m.id} icono="dosis" href={`/medicamentos/${m.id}`} titulo={`${m.nombre} · ${m.dosis ?? ""} ${m.unidad}`} sub={m.activo ? "Activo" : "Archivado"} />)}</div></Seccion>
      <Modal abierto={modal} titulo="Exportar historial" texto="Por seguridad, confirma tu identidad con tu contraseña. Se descargará un archivo con tus datos." onCerrar={() => setModal(false)}>
        <Campo label="Contraseña"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" /></Campo>
        {msg && <Aviso tono="rojo" titulo={msg} />}
        <Btn full onClick={exportar} disabled={!pass}>Descargar</Btn><Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
