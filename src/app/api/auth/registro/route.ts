import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";
import { isSameOrigin, readJson } from "@/lib/server-security";
import { PASSWORD_MIN_LENGTH, passwordProblem } from "@/lib/password-policy";

export const dynamic = "force-dynamic";
const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(256),
  nombre: z.string().trim().min(1).max(120),
  consentimiento_terminos: z.literal(true),
  consentimiento_salud: z.literal(true),
}).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "No pudimos crear la cuenta. Revisa los datos e inténtalo de nuevo." }, { status: 400, headers: noStore });
  if (passwordProblem(parsed.data.password)) {
    return NextResponse.json({ error: "No pudimos crear la cuenta. Elige una contraseña menos común." }, { status: 400, headers: noStore });
  }

  const { data, error } = await (await supabaseDeSesion()).auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${new URL(request.url).origin}/app?confirmado=1`,
      data: {
        nombre: parsed.data.nombre,
        consentimiento_terminos: true,
        consentimiento_salud: true,
        version_terminos: "borrador-2026-12",
        version_datos: "borrador-2026-12",
      },
    },
  });
  if (error) return NextResponse.json({ error: "No pudimos crear la cuenta. Verifica los datos o intenta más tarde." }, { status: 400, headers: noStore });
  return NextResponse.json({ ok: true, session: Boolean(data.session) }, { headers: noStore });
}
