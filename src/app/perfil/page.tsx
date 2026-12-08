"use client";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Fila, Seccion, Tarjeta, Titulo } from "@/components/ui";
import { useLoad, useUsuario } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { edad } from "@/lib/format";

export default function Perfil() {
  const router = useRouter();
  const u = useUsuario();
  const fam = useLoad(async (sb) => (await sb.from("perfiles_familiares").select("*").order("created_at")).data as any[]);
  async function salir() { await getSupabase().auth.signOut(); router.replace("/login"); router.refresh(); }
  const p = u.data?.perfil;
  return (
    <Shell titulo="Perfil">
      {!u.data && <Cargando />}
      {p && <Tarjeta>
        <p className="eyebrow">Perfil activo</p><h1 style={{ fontSize: 28 }}>{p.nombre || "Sin nombre"}</h1>
        <p className="sub">{p.email}</p>
        <p className="sub">Nacimiento: {edad(p.fecha_nacimiento)} · Grupo sanguíneo: {p.grupo_sanguineo || "—"}</p>
        <p className="sub">Contacto de emergencia: {p.contacto_emergencia_nombre ? `${p.contacto_emergencia_nombre} · ${p.contacto_emergencia_telefono ?? ""}` : "—"}</p>
      </Tarjeta>}
      <Seccion titulo="Familia" accion={<Btn variant="neutro" href="/perfil/familia/nueva" icon="anadir">Añadir</Btn>}>
        <div className="lista">{fam.data?.map((f) => <Fila key={f.id} titulo={f.nombre} sub={f.parentesco ?? ""} />)}</div>
      </Seccion>
      <Seccion titulo="Ajustes"><div className="lista">
        <Fila href="/perfil/preferencias" titulo="Preferencias" sub="Anticipación de recordatorios" />
        <Fila href="/perfil/accesibilidad" titulo="Accesibilidad" sub="Texto grande, contraste, movimiento" />
        <Fila href="/perfil/privacidad" titulo="Privacidad y datos" sub="Exportar o eliminar tu cuenta" />
        <Fila href="/integraciones/google" titulo="Google Calendar" sub="Sincronización de eventos" />
        <Fila href="/historial" titulo="Historial médico" sub="Antecedentes y consultas" />
      </div></Seccion>
      <Btn variant="neutro" full onClick={salir}>Cerrar sesión</Btn>
    </Shell>
  );
}
