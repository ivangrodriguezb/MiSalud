import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, readJson } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const schema = z.object({ email: z.string().email().max(254) }).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "Si podemos completar la solicitud, recibirás un correo con los siguientes pasos." }, { headers: noStore });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    await client.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${new URL(request.url).origin}/restablecer`,
    });
  }
  return NextResponse.json({ ok: true, message: "Si podemos completar la solicitud, recibirás un correo con los siguientes pasos." }, { headers: noStore });
}
