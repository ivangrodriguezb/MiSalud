"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Cargando, Fila, Modal, Seccion, Tarjeta, Titulo } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { estadoCita, fechaCorta } from "@/lib/format";
import { medicionTexto, INDICADORES } from "@/lib/agenda";

export default function Historial() {
  const { data } = useLoad(async (sb) => {
    const { data: { user } } = await sb.auth.getUser();
    const [p, c, m] = await Promise.all([sb.from("profiles").select("*").eq("id", user!.id).single(), sb.from("citas").select("*").order("fecha", { ascending: false }), sb.from("medicamentos").select("*")]);
    return { p: p.data as any, c: c.data as any[], m: m.data as any[] };
  });
  const [modal, setModal] = useState(false); const [pass, setPass] = useState(""); const [msg, setMsg] = useState("");
  if (!data) return <Shell titulo="Historial médico" back="/mi-salud"><Cargando /></Shell>;

  async function exportar() {
    setMsg("");
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    const { error } = await sb.auth.signInWithPassword({ email: user!.email!, password: pass });
    if (error) { setMsg("Contraseña incorrecta."); return; }
    const tablas = ["profiles", "perfiles_familiares", "citas", "medicamentos", "tomas", "mediciones", "eventos"];
    const out: Record<string, unknown> = {};
    for (const t of tablas) out[t] = (await sb.from(t).select("*")).data;
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mi-salud-historial.json"; a.click(); URL.revokeObjectURL(a.href);
    setModal(false); setPass("");
  }
  const { p } = data;
  return (
    <Shell titulo="Historial médico" back="/mi-salud">
      <Titulo eyebrow="Resumen clínico" titulo="Historial médico" texto="Información que has registrado. No sustituye tu historia clínica oficial." accion={<Btn variant="secundario" onClick={() => setModal(true)}>Exportar</Btn>} />
      <Tarjeta><strong>Alergias</strong><span className="sub">{p?.alergias || "Sin registrar"}</span><strong>Condiciones</strong><span className="sub">{p?.condiciones || "Sin registrar"}</span><strong>Cirugías</strong><span className="sub">{p?.cirugias || "Sin registrar"}</span></Tarjeta>
      <Seccion titulo="Consultas"><div className="lista">{data.c.map((c) => <Fila key={c.id} href={`/citas/${c.id}`} titulo={c.motivo || "Cita médica"} sub={`${fechaCorta(c.fecha)} · ${c.medico}`} estado={estadoCita[c.estado]} />)}</div></Seccion>
      <Seccion titulo="Tratamientos"><div className="lista">{data.m.map((m) => <Fila key={m.id} href={`/medicamentos/${m.id}`} titulo={`${m.nombre} · ${m.dosis ?? ""} ${m.unidad}`} sub={m.activo ? "Activo" : "Archivado"} />)}</div></Seccion>
      <Modal abierto={modal} titulo="Exportar historial" texto="Por seguridad, confirma tu identidad con tu contraseña. Se descargará un archivo con tus datos." onCerrar={() => setModal(false)}>
        <Campo label="Contraseña"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" /></Campo>
        {msg && <Aviso tono="rojo" titulo={msg} />}
        <Btn full onClick={exportar} disabled={!pass}>Descargar</Btn><Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
      </Modal>
    </Shell>
  );
}
