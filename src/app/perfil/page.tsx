"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Fila, Seccion, Tarjeta, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { edad } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

type Familiar = { id: string; nombre: string; parentesco: string | null; es_titular: boolean };
export default function Perfil() {
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);
  const { perfiles, perfilActivo, loading, error } = usePerfilActivo();
  const fam = useLoad(async (sb) => (await sb.from("perfiles_familiares").select("id,nombre,parentesco,es_titular").order("created_at")).data as Familiar[] | null);
  async function salir() {
    setCerrando(true);
    await getSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  }
  return (
    <Shell titulo="Perfil">
      {loading && <Cargando texto="Preparando tus perfiles…" />}
      {!loading && error && <Vacio titulo="No pudimos cargar tus perfiles" texto="Comprueba tu conexión e inicia sesión nuevamente." icono="aviso" />}
      {!loading && !error && !perfilActivo && perfiles.length === 0 && (
        <Tarjeta className="azul">
          <Vacio titulo="Aún no tienes perfiles" texto="Añade tu perfil familiar titular para empezar a organizar citas, medicamentos y mediciones." icono="perfil" />
          <Btn href="/perfil/familia/nueva" icon="anadir">Crear mi perfil</Btn>
        </Tarjeta>
      )}
      {perfilActivo && <Tarjeta>
        <p className="eyebrow">{perfilActivo.es_titular ? "Titular" : "Perfil familiar"}</p><h1 style={{ fontSize: 28 }}>{perfilActivo.nombre || "Sin nombre"}</h1>
        <p className="sub">Nacimiento: {edad(perfilActivo.fecha_nacimiento)} · Grupo sanguíneo: {perfilActivo.grupo_sanguineo || "—"}</p>
        <p className="sub">Contacto de emergencia: {perfilActivo.contacto_emergencia || "—"}</p>
        <Btn variant="secundario" href={`/perfil/familia/${perfilActivo.id}`}>Editar este perfil</Btn>
      </Tarjeta>}
      <Seccion titulo="Familia" accion={<Btn variant="neutro" href="/perfil/familia/nueva" icon="anadir">Añadir</Btn>}>
        <div className="lista">{fam.data?.map((f) => <Fila key={f.id} href={`/perfil/familia/${f.id}`} titulo={f.nombre} sub={f.es_titular ? "Titular de la cuenta" : f.parentesco ?? "Familiar"} />)}</div>
      </Seccion>
      <Seccion titulo="Ajustes"><div className="lista">
        <Fila href="/perfil/preferencias" titulo="Preferencias" sub="Anticipación de recordatorios" />
        <Fila href="/perfil/notificaciones" titulo="Notificaciones" sub="Push, correo, antelación y horario de silencio" />
        <Fila href="/perfil/accesibilidad" titulo="Accesibilidad" sub="Texto grande, contraste, movimiento" />
        <Fila href="/perfil/privacidad" titulo="Privacidad y datos" sub="Exportar o eliminar tu cuenta" />
        <Fila href="/integraciones/google" titulo="Google Calendar" sub="Sincronización de eventos" />
        <Fila href="/historial" titulo="Historial médico" sub="Antecedentes y consultas" />
      </div></Seccion>
      <Btn variant="neutro" full onClick={salir} disabled={cerrando}>{cerrando ? "Cerrando sesión…" : "Cerrar sesión"}</Btn>
    </Shell>
  );
}
