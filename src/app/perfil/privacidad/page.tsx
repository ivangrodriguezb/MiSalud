"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Modal, Tarjeta, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
export default function Privacidad() {
  const router = useRouter();
  const [modal, setModal] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  async function eliminar() {
    setBusy(true); setErr("");
    const r = await fetch("/api/cuenta/eliminar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!r.ok) { setErr("No pudimos eliminar la cuenta. Inténtalo de nuevo."); setBusy(false); return; }
    await getSupabase().auth.signOut({ scope: "global" }); router.replace("/login"); router.refresh();
  }
  return (
    <Shell titulo="Privacidad y datos" back="/perfil">
      <Titulo eyebrow="Tus datos" titulo="Privacidad y datos" texto="Tu información de salud es sensible. Solo tú puedes verla." />
      <Tarjeta><strong>Acceso protegido</strong><span className="sub">Cada cuenta accede únicamente a sus propios registros (seguridad por filas en la base de datos). Los documentos se guardan en un almacenamiento privado.</span></Tarjeta>
      <Btn variant="secundario" full href="/historial">Exportar mi historial</Btn>
      <Btn variant="peligro" full onClick={() => setModal(true)}>Eliminar mi cuenta</Btn>
      <Modal abierto={modal} titulo="¿Eliminar tu cuenta?" texto="Acción irreversible. Confirma tu contraseña actual para verificar que eres tú. Se eliminarán los datos y documentos asociados a tu cuenta." onCerrar={() => { setModal(false); setPassword(""); }}>
        {err && <Aviso tono="rojo" titulo={err} />}
        <Campo label="Contraseña actual"><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></Campo>
        <Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
        <Btn variant="peligro" full onClick={eliminar} disabled={busy || !password}>Confirmar eliminación</Btn>
      </Modal>
    </Shell>
  );
}
