"use client";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Cargando, Tarjeta, Titulo } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { getSupabase } from "@/lib/supabase";

type IntegracionGoogle = { conectada: boolean; email: string | null };
export default function Google() {
  const { data, recargar } = useLoad(async (sb) => (await sb.from("integraciones_google").select("*").maybeSingle()).data as IntegracionGoogle | null);
  async function desconectar() { const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser(); await sb.from("integraciones_google").upsert({ user_id: user!.id, conectada: false, email: null, conectada_en: null }); recargar(); }
  if (!data) return <Shell titulo="Google Calendar" back="/perfil"><Cargando /></Shell>;
  return (
    <Shell titulo="Google Calendar" back="/perfil">
      <Titulo eyebrow="Integraciones" titulo="Google Calendar" texto="Sincroniza tus citas con tu calendario." />
      <Tarjeta><strong>Privacidad</strong><span className="sub">Solo se compartirá la fecha, hora y un título genérico (“Cita médica”). Nunca diagnósticos ni medicamentos.</span></Tarjeta>
      {data.conectada ? (<><Aviso titulo="Conectado" texto={data.email ?? ""} /><Btn variant="peligro" full onClick={desconectar}>Desconectar</Btn></>) : <Btn full href="/integraciones/google/autorizar">Conectar con Google</Btn>}
    </Shell>
  );
}
