import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function firma(value: string) {
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!secret) throw new Error("Falta configurar el enlace de cancelación de correo.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function crearTokenCancelacion(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId, expires: Date.now() + 30 * 24 * 60 * 60 * 1000 })).toString("base64url");
  return `${payload}.${firma(payload)}`;
}

export function validarTokenCancelacion(token: string) {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length) return null;
  let expected: string;
  try {
    expected = firma(payload);
  } catch {
    return null;
  }
  const receivedBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (receivedBytes.length !== expectedBytes.length || !timingSafeEqual(receivedBytes, expectedBytes)) return null;
  try {
    const data: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || typeof data !== "object" || !("userId" in data) || !("expires" in data)) return null;
    const { userId, expires } = data;
    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId) || typeof expires !== "number" || expires <= Date.now()) return null;
    return userId;
  } catch {
    return null;
  }
}

export async function enviarCorreoRecordatorio(to: string, details: string | null, unsubscribeUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("El correo transaccional no está configurado.");

  const message = details || "Es hora de tu recordatorio en Mi Salud";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Recordatorio en Mi Salud",
      text: `${message}\n\nPuedes cancelar estos correos aquí: ${unsubscribeUrl}`,
      html: `<main style="font-family:Arial,sans-serif;line-height:1.6;color:#19351F"><h1 style="font-size:22px">Mi Salud</h1><p>${escaparHtml(message)}</p><p><a href="${escaparHtml(unsubscribeUrl)}">Cancelar los recordatorios por correo</a></p><small>Información registrada por el usuario. Mi Salud no ofrece diagnósticos.</small></main>`,
    }),
  });
  if (!response.ok) throw new Error("El proveedor de correo rechazó el envío.");
}

function escaparHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}
