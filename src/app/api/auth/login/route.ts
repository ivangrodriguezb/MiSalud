import { createHash } from "node:crypto";
import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseDeSesion } from "@/lib/supabase-server";
import { clientIp, isSameOrigin, readJson } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(256),
}).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }

  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo." }, { status: 400, headers: noStore });

  const ip = clientIp(request);
  // Huella del correo (no se guarda el correo): frena ataques a una misma cuenta aunque cambien de dirección de internet.
  const emailHash = createHash("sha256").update(parsed.data.email.trim().toLowerCase()).digest("hex");
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = supabaseAdmin();
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const [porCuenta, porIp] = await Promise.all([
      admin.from("auditoria").select("id", { count: "exact", head: true })
        .eq("evento", "login_failed").eq("email_hash", emailHash).gte("fecha", since),
      ip
        ? admin.from("auditoria").select("id", { count: "exact", head: true }).eq("evento", "login_failed").eq("ip", ip).gte("fecha", since)
        : Promise.resolve({ count: 0 }),
    ]);
    if ((porCuenta.count ?? 0) >= 5 || (porIp.count ?? 0) >= 10) {
      return NextResponse.json({ error: "No pudimos iniciar sesión. Inténtalo más tarde." }, { status: 429, headers: noStore });
    }
  }

  const client = await supabaseDeSesion();
  const { data, error } = await client.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      await supabaseAdmin().from("auditoria").insert({
        evento: "login_failed",
        ip,
        email_hash: emailHash,
        user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
      });
    }
    return NextResponse.json({ error: "No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo." }, { status: 401, headers: noStore });
  }

  return NextResponse.json({ ok: true }, { headers: noStore });
}
