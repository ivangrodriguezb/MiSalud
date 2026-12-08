"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
export default function Nuevo() {
  const router = useRouter();
  const [f, setF] = useState({ nombre: "", parentesco: "Madre", fecha_nacimiento: "", notas: "" }); const [err, setErr] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });
  async function guardar(e: React.FormEvent) {
    e.preventDefault(); const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    const { error } = await sb.from("perfiles_familiares").insert({ ...f, fecha_nacimiento: f.fecha_nacimiento || null, user_id: user!.id });
    if (error) setErr(error.message); else router.push("/perfil");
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
          <Campo label="Notas"><input value={f.notas} onChange={set("notas")} /></Campo>
        </div>
      </Shell>
    </form>
  );
}
