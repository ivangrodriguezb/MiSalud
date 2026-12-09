import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";
import { isSameOrigin, readJson } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };
const columns = "push_habilitado,correo_habilitado,mostrar_detalles_notificacion,anticipacion_minutos,silencio_desde,silencio_hasta";
const schema = z.object({
  push_habilitado: z.boolean(),
  correo_habilitado: z.boolean(),
  mostrar_detalles_notificacion: z.boolean(),
  anticipacion_minutos: z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30), z.literal(60)]),
  silencio_desde: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  silencio_hasta: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
}).strict();

export async function GET() {
  const supabase = await supabaseDeSesion();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Inicia sesión para ver tus preferencias." }, { status: 401, headers: noStore });
  const { data, error } = await supabase.from("preferencias").select(columns).eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "No se pudieron cargar las preferencias." }, { status: 500, headers: noStore });
  return NextResponse.json({
    push_habilitado: data?.push_habilitado ?? false,
    correo_habilitado: data?.correo_habilitado ?? false,
    mostrar_detalles_notificacion: data?.mostrar_detalles_notificacion ?? false,
    anticipacion_minutos: data?.anticipacion_minutos ?? 15,
    silencio_desde: (data?.silencio_desde ?? "22:00").slice(0, 5),
    silencio_hasta: (data?.silencio_hasta ?? "07:00").slice(0, 5),
  }, { headers: noStore });
}

export async function PUT(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Revisa las opciones de notificación." }, { status: 400, headers: noStore });
  const supabase = await supabaseDeSesion();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Inicia sesión para guardar tus preferencias." }, { status: 401, headers: noStore });
  if (parsed.data.correo_habilitado && !user.email) {
    return NextResponse.json({ error: "Tu cuenta no tiene un correo disponible." }, { status: 400, headers: noStore });
  }
  const { error } = await supabase.from("preferencias").upsert({
    user_id: user.id,
    ...parsed.data,
  }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: "No se pudieron guardar las preferencias." }, { status: 500, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
