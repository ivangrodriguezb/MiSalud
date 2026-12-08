"use client";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Btn, Tarjeta, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
export default function Autorizar() {
  const router = useRouter();
  async function permitir() {
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    await sb.from("integraciones_google").upsert({ user_id: user!.id, conectada: true, email: user!.email, conectada_en: new Date().toISOString() });
    router.push("/listo?tipo=google");
  }
  return (
    <Shell titulo="Autorizar acceso" back="/integraciones/google">
      <Titulo eyebrow="Modo demostración" titulo="Permisos solicitados" texto="Esta versión simula la conexión. El OAuth real con Google se activa en la fase de publicación." />
      <Tarjeta><strong>Mi Salud podrá</strong><span className="sub">• Crear eventos de citas en tu calendario.<br />• Leer su disponibilidad para evitar conflictos.</span></Tarjeta>
      <Btn full onClick={permitir}>Permitir</Btn><Btn variant="neutro" full href="/integraciones/google">Cancelar</Btn>
    </Shell>
  );
}
