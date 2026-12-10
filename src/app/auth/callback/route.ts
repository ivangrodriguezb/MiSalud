import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
const VERSION_TERMINOS = "2026-12-09";

// Google devuelve a la persona aquí. Solo se redirige a rutas fijas de la app (nunca a una dirección que venga en el enlace).
export async function GET(request: NextRequest) {
  const origen = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const acepto = request.nextUrl.searchParams.get("c") === "1";
  const ir = (ruta: string) => { const r = NextResponse.redirect(`${origen}${ruta}`); r.headers.set("Cache-Control", "no-store"); return r; };
  if (!code || code.length > 500) return ir("/login?aviso=google-error");

  const supabase = await supabaseDeSesion();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return ir("/login?aviso=google-error");

  if (acepto) await supabase.rpc("registrar_mis_consentimientos", { p_version: VERSION_TERMINOS });
  const { count } = await supabase.from("consentimientos").select("id", { count: "exact", head: true }).eq("user_id", data.user.id);
  if (!count) {
    // Cuenta nueva con Google sin haber aceptado: se cierra la sesión y se pide aceptar primero.
    await supabase.auth.signOut();
    return ir("/login?modo=crear&aviso=google-terminos");
  }
  return ir("/app");
}
