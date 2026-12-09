import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";
import { configurarWebPush, enviarWebPush, suscripcionCaducada, type PushSubscriptionRecord } from "@/lib/push-server";
import { isSameOrigin } from "@/lib/server-security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  if (!configurarWebPush()) return NextResponse.json({ error: "El envío de avisos aún no está configurado." }, { status: 503, headers: noStore });
  const supabase = await supabaseDeSesion();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Inicia sesión para probar avisos." }, { status: 401, headers: noStore });
  const { data: preferences, error: preferenceError } = await supabase.from("preferencias")
    .select("push_habilitado").eq("user_id", user.id).maybeSingle();
  if (preferenceError) return NextResponse.json({ error: "No se pudieron consultar tus preferencias." }, { status: 500, headers: noStore });
  if (!preferences?.push_habilitado) return NextResponse.json({ error: "Activa los avisos push antes de probarlos." }, { status: 400, headers: noStore });

  const { data: subscriptions, error: subscriptionError } = await supabase.from("push_subscriptions")
    .select("endpoint,p256dh,auth").eq("user_id", user.id);
  if (subscriptionError) return NextResponse.json({ error: "No se pudieron consultar tus dispositivos." }, { status: 500, headers: noStore });
  if (!subscriptions?.length) return NextResponse.json({ error: "No hay un dispositivo habilitado para recibir avisos." }, { status: 404, headers: noStore });

  let delivered = 0;
  for (const subscription of subscriptions as PushSubscriptionRecord[]) {
    try {
      await enviarWebPush(subscription, {
        title: "Mi Salud",
        body: "Es hora de tu recordatorio en Mi Salud",
        url: "/notificaciones",
      });
      await supabase.from("push_subscriptions").update({ ultimo_envio: new Date().toISOString() })
        .eq("user_id", user.id).eq("endpoint", subscription.endpoint);
      delivered++;
    } catch (error) {
      if (suscripcionCaducada(error)) {
        await supabase.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", subscription.endpoint);
      }
    }
  }
  if (delivered === 0) return NextResponse.json({ error: "No se pudo enviar la prueba a tus dispositivos." }, { status: 502, headers: noStore });
  return NextResponse.json({ ok: true, enviados: delivered }, { headers: noStore });
}
