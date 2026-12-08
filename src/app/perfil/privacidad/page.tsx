"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Modal, Tarjeta, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
export default function Privacidad() {
  const router = useRouter();
  const [modal, setModal] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function eliminar() {
    setBusy(true); setErr("");
    const r = await fetch("/api/cuenta/eliminar", { method: "POST" });
    if (!r.ok) { setErr("No pudimos eliminar la cuenta. Inténtalo de nuevo."); setBusy(false); return; }
    await getSupabase().auth.signOut(); router.replace("/login"); router.refresh();
  }
  return (
    <Shell titulo="Privacidad y datos" back="/perfil">
      <Titulo eyebrow="Tus datos" titulo="Privacidad y datos" texto="Tu información de salud es sensible. Solo tú puedes verla." />
      <Tarjeta><strong>Acceso protegido</strong><span className="sub">Cada cuenta accede únicamente a sus propios registros (seguridad por filas en la base de datos). Los documentos se guardan en un almacenamiento privado.</span></Tarjeta>
      <Btn variant="secundario" full href="/historial">Exportar mi historial</Btn>
      <Btn variant="peligro" full onClick={() => setModal(true)}>Eliminar mi cuenta</Btn>
      <Modal abierto={modal} titulo="¿Eliminar tu cuenta?" texto="Acción irreversible. Esta acción solicita la eliminación de tu cuenta y de los datos asociados. Consulta la política de privacidad para conocer las excepciones de conservación aplicables." onCerrar={() => setModal(false)}>
        {err && <Aviso tono="rojo" titulo={err} />}
        <Btn variant="neutro" full onClick={() => setModal(false)}>Cancelar</Btn>
        <Btn variant="peligro" full onClick={eliminar} disabled={busy}>Confirmar eliminación</Btn>
      </Modal>
    </Shell>
  );
}
