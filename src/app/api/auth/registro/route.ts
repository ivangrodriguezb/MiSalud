import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";
import { isSameOrigin, readJson } from "@/lib/server-security";
import { PASSWORD_MIN_LENGTH, passwordProblem } from "@/lib/password-policy";
import { contrasenaFiltrada } from "@/lib/contrasena-filtrada";

export const dynamic = "force-dynamic";
const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(256),
  nombre: z.string().trim().min(1).max(120),
  consentimiento_terminos: z.literal(true),
  consentimiento_salud: z.literal(true),
}).strict();
const noStore = { "Cache-Control": "no-store, max-age=0" };

function mensajeRegistro(error: { code?: string | null; message: string; status?: number | null }) {
  const code = error.code?.toLowerCase() ?? "";
  const message = error.message.toLowerCase();
  if (error.status === 429 || code.includes("rate_limit") || message.includes("rate limit")) {
    return "Se alcanzó el límite temporal de registros o correos. Espera un poco e inténtalo de nuevo.";
  }
  if (code.includes("email_exists") || code.includes("user_already_exists")) {
    return "Ese correo ya tiene una cuenta. Inicia sesión o usa «¿Olvidaste tu contraseña?» para recuperarla.";
  }
  if (code.includes("redirect") || message.includes("redirect") || message.includes("not allowed")) {
    return "Supabase rechazó la dirección de confirmación. Revisa Authentication → URL Configuration y permite la URL de Mi Salud.";
  }
  if (code.includes("email_address_not_authorized") || message.includes("smtp") || message.includes("email provider")
    || (/email|mail/.test(message) && /(send|sending|delivery)/.test(message))) {
    return "Supabase no pudo enviar el correo de confirmación. Revisa la configuración SMTP y el dominio del remitente.";
  }
  if (code.includes("weak_password") || message.includes("password")) {
    return "La contraseña no cumple los requisitos. Usa una contraseña más larga y menos común.";
  }
  if (message.includes("database error") || message.includes("schema cache") || message.includes("trigger")) {
    return "La base de datos no pudo completar el registro. Ejecuta las migraciones de Supabase y vuelve a intentarlo.";
  }
  return `No pudimos crear la cuenta. Código de Supabase: ${error.code ?? "sin código"}. Revisa Authentication → Logs.`;
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request) || !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  }
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ error: "No pudimos crear la cuenta. Revisa los datos e inténtalo de nuevo." }, { status: 400, headers: noStore });
  if (passwordProblem(parsed.data.password)) {
    return NextResponse.json({ error: "No pudimos crear la cuenta. Elige una contraseña menos común." }, { status: 400, headers: noStore });
  }
  if (await contrasenaFiltrada(parsed.data.password)) {
    return NextResponse.json({ error: "Esa contraseña apareció en filtraciones de internet. Elige otra diferente para proteger tu cuenta." }, { status: 400, headers: noStore });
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
        version_terminos: "2026-12-09",
        version_datos: "2026-12-09",
      },
    },
  });
  if (error) {
    console.error("Supabase signup failed", { code: error.code, status: error.status });
    return NextResponse.json({ error: mensajeRegistro(error) }, { status: 400, headers: noStore });
  }
  return NextResponse.json({ ok: true, session: Boolean(data.session) }, { headers: noStore });
}
