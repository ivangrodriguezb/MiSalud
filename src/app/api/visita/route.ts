import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { clientIp, isSameOrigin, readJson } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const vacio = () => new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

function origenDe(ref: string, propio: string) {
  try {
    const h = new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, "");
    if (!h || h === propio) return null;
    if (/facebook|fb\.com|fb\.me/.test(h)) return "Facebook";
    if (/instagram/.test(h)) return "Instagram";
    if (/whatsapp|wa\.me/.test(h)) return "WhatsApp";
    if (/tiktok/.test(h)) return "TikTok";
    if (/youtube|youtu\.be/.test(h)) return "YouTube";
    if (/google\./.test(h)) return "Google";
    if (/t\.co$|twitter|x\.com/.test(h)) return "X";
    return h.slice(0, 100);
  } catch {
    return null;
  }
}

// Cuenta una visita sin cookies ni datos personales: la huella cambia cada día y no se puede revertir.
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return vacio();
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || /bot|crawl|spider|slurp|preview|headless|vercel|lighthouse|facebookexternalhit|whatsapp\//i.test(ua)) return vacio();
  const body = (await readJson(request)) as { ruta?: unknown; ref?: unknown } | null;
  const ruta = typeof body?.ruta === "string" && body.ruta.startsWith("/") ? body.ruta.split("?")[0].slice(0, 200) : null;
  if (!ruta) return vacio();
  const dia = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
  const sal = process.env.EMAIL_UNSUBSCRIBE_SECRET ?? process.env.CRON_SECRET ?? "mi-salud";
  const visitante = createHash("sha256").update(`${clientIp(request) ?? "-"}|${ua}|${dia}|${sal}`).digest("hex");
  const dispositivo = /ipad|tablet/i.test(ua) ? "tableta" : /mobi|android|iphone/i.test(ua) ? "celular" : "computador";
  const origen = typeof body?.ref === "string" ? origenDe(body.ref, request.nextUrl.hostname) : null;
  const con_sesion = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  await supabaseAdmin().from("visitas").insert({ ruta, visitante, origen, dispositivo, con_sesion });
  return vacio();
}
