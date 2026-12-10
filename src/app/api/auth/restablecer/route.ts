import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseDeSesion } from "@/lib/supabase-server";
import { clientIp, isSameOrigin, readJson } from "@/lib/server-security";
import { PASSWORD_MIN_LENGTH, passwordProblem } from "@/lib/password-policy";
import { contrasenaFiltrada } from "@/lib/contrasena-filtrada";

export const dynamic = "force-dynamic";
const schema = z.object({ password: z.string().min(PASSWORD_MIN_LENGTH).max(256) }).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: "Elige una contraseña menos común de al menos 10 caracteres." }, { status: 400, headers: noStore });
  }
  if (passwordProblem(parsed.data.password)) {
    return NextResponse.json({ error: "Elige una contraseña menos común de al menos 10 caracteres." }, { status: 400, headers: noStore });
  }
  if (await contrasenaFiltrada(parsed.data.password)) {
    return NextResponse.json({ error: "Esa contraseña apareció en filtraciones de internet. Elige otra diferente para proteger tu cuenta." }, { status: 400, headers: noStore });
  }

  const client = await supabaseDeSesion();
  const { data: { user }, error: sessionError } = await client.auth.getUser();
  if (sessionError || !user) return NextResponse.json({ error: "El enlace pudo vencer. Solicita uno nuevo." }, { status: 401, headers: noStore });

  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  if (error) return NextResponse.json({ error: "No pudimos cambiar la contraseña. Solicita un enlace nuevo." }, { status: 400, headers: noStore });

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await supabaseAdmin().from("auditoria").insert({
      user_id: user.id,
      evento: "password_changed",
      ip: clientIp(request),
      user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
    });
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
