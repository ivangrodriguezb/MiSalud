"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { usePerfilActivo } from "@/lib/active-profile";
export default function Nuevo() {
  const router = useRouter();
  const { recargarPerfiles } = usePerfilActivo();
  const [f, setF] = useState({ nombre: "", parentesco: "Madre", fecha_nacimiento: "", grupo_sanguineo: "", alergias: "", condiciones: "", cirugias: "", contacto_emergencia: "", notas: "" }); const [err, setErr] = useState("");
  const [autorizado, setAutorizado] = useState(false);
  const [menorEdad, setMenorEdad] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setF((current) => ({ ...current, [k]: value }));
    if (k === "fecha_nacimiento") {
      const nacimiento = new Date(`${value}T00:00:00`);
      const limite = new Date();
      limite.setFullYear(limite.getFullYear() - 18);
      setMenorEdad(Boolean(value) && nacimiento > limite);
    }
  };
  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!autorizado) { setErr("Confirma que tienes autorización para registrar los datos de esta persona."); return; }
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (!user) { setErr("Inicia sesión e inténtalo de nuevo."); return; }
    const { error } = await sb.from("perfiles_familiares").insert({
      ...f,
      fecha_nacimiento: f.fecha_nacimiento || null,
      grupo_sanguineo: f.grupo_sanguineo || null,
      user_id: user.id,
      es_titular: false,
      autorizacion_datos_en: new Date().toISOString(),
    });
    if (error) setErr("No se pudo guardar el perfil familiar. Revisa los datos e inténtalo de nuevo.");
    else { await recargarPerfiles(); router.push("/perfil"); }
  }
  return (
    <form onSubmit={guardar}>
      <Shell titulo="Nuevo perfil familiar" back="/perfil" acciones={<><Btn variant="neutro" href="/perfil">Cancelar</Btn><Btn type="submit">Guardar perfil</Btn></>}>
        <Titulo eyebrow="Familia" titulo="Añadir familiar" texto="Gestiona la salud de quienes cuidas." />
        {err && <Aviso tono="rojo" titulo={err} />}
        <div className="grupo form-grid">
          <Campo label="Nombre"><input value={f.nombre} onChange={set("nombre")} required /></Campo>
          <Campo label="Parentesco"><select value={f.parentesco} onChange={set("parentesco")}>{["Madre", "Padre", "Pareja", "Hijo/a", "Hermano/a", "Otro"].map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo label="Fecha de nacimiento"><input type="date" value={f.fecha_nacimiento} onChange={set("fecha_nacimiento")} /></Campo>
          <Campo label="Grupo sanguíneo"><input value={f.grupo_sanguineo} onChange={set("grupo_sanguineo")} /></Campo>
          <Campo label="Alergias"><textarea rows={2} value={f.alergias} onChange={set("alergias")} maxLength={2000} /></Campo>
          <Campo label="Condiciones"><textarea rows={2} value={f.condiciones} onChange={set("condiciones")} maxLength={2000} /></Campo>
          <Campo label="Cirugías"><textarea rows={2} value={f.cirugias} onChange={set("cirugias")} maxLength={2000} /></Campo>
          <Campo label="Contacto de emergencia"><input value={f.contacto_emergencia} onChange={set("contacto_emergencia")} maxLength={300} /></Campo>
          <Campo label="Notas"><input value={f.notas} onChange={set("notas")} maxLength={2000} /></Campo>
          <label className="consent-check"><input type="checkbox" checked={autorizado} onChange={(event) => setAutorizado(event.target.checked)} /><span>Confirmo que tengo autorización para registrar los datos de esta persona.</span></label>
          {menorEdad && <Aviso titulo="Datos de una persona menor de edad" texto="Registra esta información solo si tienes autorización para hacerlo y protege el acceso a la cuenta." />}
        </div>
      </Shell>
    </form>
  );
}
