"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Cargando, Modal, Titulo } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { usePerfilActivo } from "@/lib/active-profile";

type FamiliarEditable = {
  id: string;
  nombre: string;
  parentesco: string | null;
  fecha_nacimiento: string | null;
  grupo_sanguineo: string | null;
  alergias: string | null;
  condiciones: string | null;
  cirugias: string | null;
  contacto_emergencia: string | null;
  notas: string | null;
  es_titular: boolean;
  autorizacion_datos_en: string | null;
};

export default function EditarFamiliar() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { recargarPerfiles } = usePerfilActivo();
  const { data: familiar } = useLoad(async (sb) => (
    await sb.from("perfiles_familiares").select("*").eq("id", id).maybeSingle()
  ).data as FamiliarEditable | null, id);
  const [changes, setChanges] = useState<Partial<Omit<FamiliarEditable, "id" | "es_titular">>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [autorizacion, setAutorizacion] = useState(false);

  const form = familiar ? {
    nombre: changes.nombre ?? familiar.nombre,
    parentesco: changes.parentesco ?? familiar.parentesco ?? "",
    fecha_nacimiento: changes.fecha_nacimiento ?? familiar.fecha_nacimiento ?? "",
    grupo_sanguineo: changes.grupo_sanguineo ?? familiar.grupo_sanguineo ?? "",
    alergias: changes.alergias ?? familiar.alergias ?? "",
    condiciones: changes.condiciones ?? familiar.condiciones ?? "",
    cirugias: changes.cirugias ?? familiar.cirugias ?? "",
    contacto_emergencia: changes.contacto_emergencia ?? familiar.contacto_emergencia ?? "",
    notas: changes.notas ?? familiar.notas ?? "",
  } : null;

  function cambiar(campo: keyof Omit<FamiliarEditable, "id" | "es_titular">, valor: string) {
    setChanges((actual) => ({ ...actual, [campo]: valor }));
  }

  async function guardar(event: React.FormEvent) {
    event.preventDefault();
    if (!familiar || !form) return;
    if (!familiar.es_titular && !familiar.autorizacion_datos_en && !autorizacion) {
      setError("Confirma que tienes autorización para registrar los datos de esta persona.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: saveError } = await getSupabase()
      .from("perfiles_familiares")
      .update({
        ...form,
        fecha_nacimiento: form.fecha_nacimiento || null,
        grupo_sanguineo: form.grupo_sanguineo || null,
        ...(!familiar.es_titular && !familiar.autorizacion_datos_en ? { autorizacion_datos_en: new Date().toISOString() } : {}),
      })
      .eq("id", familiar.id);
    if (saveError) {
      setError("No se pudieron guardar los cambios. Revisa los datos e inténtalo de nuevo.");
      setBusy(false);
      return;
    }
    await recargarPerfiles();
    router.push("/perfil");
  }

  async function eliminar() {
    if (!familiar || familiar.es_titular) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await getSupabase().from("perfiles_familiares").delete().eq("id", familiar.id);
    if (deleteError) {
      setError("No se pudo eliminar el perfil. Inténtalo de nuevo.");
      setBusy(false);
      setConfirmarBorrado(false);
      return;
    }
    await recargarPerfiles();
    router.push("/perfil");
  }

  if (!familiar || !form) return <Shell titulo="Perfil familiar" back="/perfil"><Cargando /></Shell>;

  return (
    <form onSubmit={guardar}>
      <Shell titulo="Perfil familiar" back="/perfil" acciones={<><Btn variant="neutro" href="/perfil">Cancelar</Btn><Btn type="submit" disabled={busy}>Guardar cambios</Btn></>}>
        <Titulo eyebrow={familiar.es_titular ? "Titular" : "Familia"} titulo="Datos del perfil" texto="La información se guarda en la cuenta y solo es visible para quien tiene acceso a ella." />
        {error && <Aviso tono="rojo" titulo={error} />}
        <div className="grupo form-grid">
          <Campo label="Nombre"><input value={form.nombre} onChange={(event) => cambiar("nombre", event.target.value)} required maxLength={120} /></Campo>
          <Campo label="Parentesco"><input value={form.parentesco} onChange={(event) => cambiar("parentesco", event.target.value)} maxLength={80} /></Campo>
          <Campo label="Fecha de nacimiento"><input type="date" value={form.fecha_nacimiento} onChange={(event) => cambiar("fecha_nacimiento", event.target.value)} /></Campo>
          <Campo label="Grupo sanguíneo"><input value={form.grupo_sanguineo} onChange={(event) => cambiar("grupo_sanguineo", event.target.value)} maxLength={20} /></Campo>
          <Campo label="Alergias"><textarea rows={2} value={form.alergias} onChange={(event) => cambiar("alergias", event.target.value)} maxLength={2000} /></Campo>
          <Campo label="Condiciones"><textarea rows={2} value={form.condiciones} onChange={(event) => cambiar("condiciones", event.target.value)} maxLength={2000} /></Campo>
          <Campo label="Cirugías"><textarea rows={2} value={form.cirugias} onChange={(event) => cambiar("cirugias", event.target.value)} maxLength={2000} /></Campo>
          <Campo label="Contacto de emergencia"><input value={form.contacto_emergencia} onChange={(event) => cambiar("contacto_emergencia", event.target.value)} maxLength={300} /></Campo>
          <Campo label="Notas"><textarea rows={2} value={form.notas} onChange={(event) => cambiar("notas", event.target.value)} maxLength={2000} /></Campo>
        </div>
        {!familiar.es_titular && !familiar.autorizacion_datos_en && (
          <label className="consent-check">
            <input type="checkbox" checked={autorizacion} onChange={(event) => setAutorizacion(event.target.checked)} />
            <span>Confirmo que tengo autorización para registrar los datos de esta persona.</span>
          </label>
        )}
        {!familiar.es_titular && <Btn variant="peligro" full onClick={() => setConfirmarBorrado(true)}>Eliminar perfil familiar</Btn>}
        <Modal abierto={confirmarBorrado} titulo="¿Eliminar este perfil?" texto="También se borrarán las citas, medicamentos, tomas, mediciones, eventos y avisos asociados a esta persona. Esta acción no se puede deshacer." onCerrar={() => setConfirmarBorrado(false)}>
          <Btn variant="peligro" full onClick={eliminar} disabled={busy}>Sí, eliminar perfil y sus datos</Btn>
          <Btn variant="neutro" full onClick={() => setConfirmarBorrado(false)}>Cancelar</Btn>
        </Modal>
      </Shell>
    </form>
  );
}
