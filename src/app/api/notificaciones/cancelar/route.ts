import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { validarTokenCancelacion } from "@/lib/reminder-email";
import { isSameOrigin } from "@/lib/server-security";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };

function pagina(token: string, mensaje: string, desactivado: boolean) {
  const safeToken = token.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const content = desactivado
    ? `<h1>Recordatorios por correo cancelados</h1><p>No enviaremos más recordatorios a esta cuenta.</p>`
    : `<h1>Cancelar recordatorios por correo</h1><p>${mensaje}</p><form method="post"><input type="hidden" name="token" value="${safeToken}"><button type="submit">Confirmar cancelación</button></form>`;
  return new NextResponse(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mi Salud</title><body style="font-family:Arial,sans-serif;max-width:640px;margin:48px auto;padding:24px;color:#19351F">${content}</body></html>`, {
    headers: { ...noStore, "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff" },
  });
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!validarTokenCancelacion(token)) return pagina("", "El enlace venció o no es válido.", false);
  return pagina(token, "Confirma para dejar de recibir recordatorios por correo.", false);
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Solicitud no válida." }, { status: 403, headers: noStore });
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  const size = Number(request.headers.get("content-length") ?? 0);
  if (!contentType.startsWith("application/x-www-form-urlencoded") || size > 4096) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400, headers: noStore });
  }
  const body = await request.text();
  if (body.length > 4096) return NextResponse.json({ error: "Solicitud no válida." }, { status: 400, headers: noStore });
  const params = new URLSearchParams(body);
  const token = params.get("token") ?? "";
  const userId = validarTokenCancelacion(token);
  if (!userId) return pagina("", "El enlace venció o no es válido.", false);
  const { error } = await supabaseAdmin().from("preferencias").update({ correo_habilitado: false }).eq("user_id", userId);
  if (error) return pagina("", "No se pudo cancelar el correo. Inténtalo más tarde.", false);
  return pagina("", "", true);
}
