"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Fila, Seccion, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";
import { esAdmin } from "@/lib/admin";
import { edad } from "@/lib/format";
import { usePerfilActivo } from "@/lib/active-profile";

type Familiar = { id: string; nombre: string; parentesco: string | null; es_titular: boolean };
export default function Perfil() {
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);
  const { perfiles, perfilActivo, loading, error } = usePerfilActivo();
  const [admin, setAdmin] = useState(false);
  useEffect(() => { getSupabase().auth.getSession().then(({ data }) => setAdmin(esAdmin(data.session?.user))).catch(() => {}); }, []);
  const fam = useLoad(async (sb) => (await sb.from("perfiles_familiares").select("id,nombre,parentesco,es_titular").order("created_at")).data as Familiar[] | null);
  async function salir() {
    setCerrando(true);
    await getSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  }
  return (
    <Shell titulo="Perfil">
      <Titulo eyebrow="Tu espacio" titulo="Perfil y configuración" texto="Gestiona tus datos y los perfiles de tu familia." />
      {loading && <Cargando texto="Preparando tus perfiles…" />}
      {!loading && error && <Vacio titulo="No pudimos cargar tus perfiles" texto={error} icono="aviso" />}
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
        <div className="lista">{fam.data?.map((f) => <Fila key={f.id} icono="perfil" href={`/perfil/familia/${f.id}`} titulo={f.nombre} sub={f.es_titular ? "Titular de la cuenta" : f.parentesco ?? "Familiar"} />)}</div>
      </Seccion>
      <Seccion titulo="Ajustes"><div className="lista">
        {admin && <Fila icono="grafica" href="/admin" titulo="Administración" sub="Registros, visitas y estado de la app" />}
        <Fila icono="aviso" href="/perfil/notificaciones" titulo="Preferencias de notificaciones" sub="Avisos en el celular, horarios y silencio" />
        <Fila icono="texto" href="/perfil/accesibilidad" titulo="Accesibilidad" sub="Tamaño de texto, contraste y movimiento" />
        <Fila icono="seguridad" href="/perfil/privacidad" titulo="Privacidad y datos" sub="Exportar o eliminar tu cuenta" />
        <Fila icono="cita" href="/integraciones/google" titulo="Calendario del celular" sub="Google Calendar, iPhone u Outlook" />
        <Fila icono="documento" href="/historial" titulo="Historial médico" sub="Antecedentes y consultas" />
      </div></Seccion>
      <Btn variant="neutro" full onClick={salir} disabled={cerrando}>{cerrando ? "Cerrando sesión…" : "Cerrar sesión"}</Btn>
      <p className="creditos">Mi Salud fue creada por <b>Iván Gerardo Rodríguez Bustamante</b> · <a href="mailto:ivan.rodriguezbu@gmail.com">ivan.rodriguezbu@gmail.com</a> · <a href="https://wa.me/573052319414" target="_blank" rel="noopener noreferrer">WhatsApp 305 231 9414</a></p>
    </Shell>
  );
}
