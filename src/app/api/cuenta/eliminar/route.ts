import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseDeSesion } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const requestSchema = z.object({ password: z.string().min(1).max(256) }).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

function respuesta(body: object, status: number) {
  return NextResponse.json(body, { status, headers: noStore });
}

function requestIp(request: NextRequest): string | null {
  const candidate = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? request.headers.get("x-real-ip");
  return candidate && isIP(candidate) ? candidate : null;
}

async function listarArchivos(admin: ReturnType<typeof supabaseAdmin>, prefix: string): Promise<string[]> {
  const bucket = admin.storage.from("documentos");
  const paths: string[] = [];
  let offset = 0;
  while (true) {
    const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
    if (error) throw new Error("storage_list_failed");
    for (const item of data) {
      const path = `${prefix}/${item.name}`;
      if (item.id) paths.push(path);
      else paths.push(...await listarArchivos(admin, path));
    }
    if (data.length < 1000) break;
    offset += data.length;
  }
  return paths;
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(request.url).origin
      || request.headers.get("sec-fetch-site") === "cross-site"
      || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return respuesta({ error: "Solicitud no válida." }, 403);
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return respuesta({ error: "No pudimos completar la solicitud." }, 400);

  const sessionClient = await supabaseDeSesion();
  const { data: { user }, error: sessionError } = await sessionClient.auth.getUser();
  if (sessionError || !user?.email) return respuesta({ error: "Inicia sesión e inténtalo de nuevo." }, 401);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return respuesta({ error: "No pudimos completar la solicitud ahora. Inténtalo más tarde." }, 503);
  }

  const admin = supabaseAdmin();
  const ip = requestIp(request);
  const desde = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: rateError } = await admin.from("cuenta_eliminacion_intentos")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("creado_en", desde);
  if (rateError) return respuesta({ error: "No pudimos completar la solicitud ahora." }, 503);
  if ((count ?? 0) >= 3) return respuesta({ error: "Demasiados intentos. Espera una hora e inténtalo de nuevo." }, 429);

  const { error: insertAttemptError } = await admin.from("cuenta_eliminacion_intentos")
    .insert({ user_id: user.id, ip });
  if (insertAttemptError) return respuesta({ error: "No pudimos completar la solicitud ahora." }, 503);

  const verifier = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data: verified, error: passwordError } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.password,
  });
  if (passwordError || verified.user?.id !== user.id) {
    return respuesta({ error: "No pudimos verificar la contraseña. Inténtalo de nuevo." }, 401);
  }

  const { error: auditError } = await admin.from("auditoria").insert({
    user_id: user.id,
    evento: "account_deletion",
    ip,
    user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
  });
  if (auditError) return respuesta({ error: "No pudimos completar la solicitud ahora." }, 503);

  try {
    const paths = await listarArchivos(admin, user.id);
    for (let offset = 0; offset < paths.length; offset += 100) {
      const { error } = await admin.storage.from("documentos").remove(paths.slice(offset, offset + 100));
      if (error) throw new Error("storage_remove_failed");
    }
  } catch {
    return respuesta({ error: "No pudimos eliminar todos los datos asociados. Contacta al soporte." }, 500);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) return respuesta({ error: "No pudimos eliminar la cuenta. Contacta al soporte." }, 500);
  return respuesta({ ok: true }, 200);
}
