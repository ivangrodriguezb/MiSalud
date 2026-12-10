import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";
import { isSameOrigin, readJson } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };
const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2048).refine((value) => new URL(value).protocol === "https:"),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(200),
  }),
  // Los navegadores incluyen este dato (casi siempre null); se acepta y se ignora.
  expirationTime: z.number().nullable().optional(),
}).strict();
const deleteSchema = z.object({ endpoint: z.string().url().max(2048) }).strict();

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = subscriptionSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Suscripción no válida." }, { status: 400, headers: noStore });
  const supabase = await supabaseDeSesion();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Inicia sesión para activar avisos." }, { status: 401, headers: noStore });
  const { error } = await supabase.from("push_subscriptions").upsert({
    user_id: user.id,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
  }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: "No se pudo guardar este dispositivo." }, { status: 500, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = deleteSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Solicitud no válida." }, { status: 400, headers: noStore });
  const supabase = await supabaseDeSesion();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401, headers: noStore });
  const { error } = await supabase.from("push_subscriptions")
    .delete().eq("user_id", user.id).eq("endpoint", parsed.data.endpoint);
  if (error) return NextResponse.json({ error: "No se pudo desactivar este dispositivo." }, { status: 500, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
