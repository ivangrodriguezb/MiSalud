import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { configurarWebPush, enviarWebPush, suscripcionCaducada, type PushSubscriptionRecord } from "@/lib/push-server";
import { crearTokenCancelacion, enviarCorreoRecordatorio } from "@/lib/reminder-email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store, max-age=0" };
const HOUR_MS = 60 * 60 * 1000;

type Preference = {
  user_id: string;
  push_habilitado: boolean;
  correo_habilitado: boolean;
  mostrar_detalles_notificacion: boolean;
  anticipacion_minutos: number;
  silencio_desde: string;
  silencio_hasta: string;
};
type Reminder = {
  userId: string;
  profileId: string;
  eventKey: string;
  eventAt: Date;
  detail: string;
  isMedication: boolean;
  path: string;
  takeUrl?: string;
  /** Hora exacta en que se debe avisar (avisos adicionales de cita y aviso principal elegido en la cita). */
  deliverAt?: Date;
};

const MINUTOS_AVISO: Record<string, number> = { "En el momento": 0, "5 minutos antes": 5, "15 minutos antes": 15, "30 minutos antes": 30, "1 día antes": 1440 };
const hora12 = (h: string) => { const [hh, mm] = h.split(":").map(Number); return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "a. m." : "p. m."}`; };

function isAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const authorization = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const received = request.headers.get("x-cron-secret") ?? authorization ?? "";
  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes);
}

function bogotaDate(now: Date) {
  return new Date(now.getTime() - 5 * HOUR_MS).toISOString().slice(0, 10);
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function colombiaTime(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.slice(0, 5).split(":").map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite) || hour > 23 || minute > 59) return null;
  return new Date(Date.UTC(year, month - 1, day, hour + 5, minute));
}

function silenceAdjustedTime(target: Date, preference: Preference) {
  const local = new Date(target.getTime() - 5 * HOUR_MS);
  const localDate = local.toISOString().slice(0, 10);
  const localMinute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const [startHour, startMinute] = preference.silencio_desde.slice(0, 5).split(":").map(Number);
  const [endHour, endMinute] = preference.silencio_hasta.slice(0, 5).split(":").map(Number);
  const silenceStart = startHour * 60 + startMinute;
  const silenceEnd = endHour * 60 + endMinute;
  if (silenceStart === silenceEnd) return target;
  const quiet = silenceStart < silenceEnd
    ? localMinute >= silenceStart && localMinute < silenceEnd
    : localMinute >= silenceStart || localMinute < silenceEnd;
  if (!quiet) return target;
  const endDate = silenceStart > silenceEnd && localMinute >= silenceStart ? addDays(localDate, 1) : localDate;
  return colombiaTime(endDate, preference.silencio_hasta);
}

function makeReminderTime(eventAt: Date, preference: Preference) {
  const scheduled = new Date(eventAt.getTime() - preference.anticipacion_minutos * 60_000);
  return silenceAdjustedTime(scheduled, preference);
}

function safeSiteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
    return url.origin;
  } catch {
    return null;
  }
}

async function reclamarEnvio(admin: ReturnType<typeof supabaseAdmin>, event: Reminder, channel: "push" | "correo") {
  const { data, error } = await admin.rpc("reclamar_recordatorio", {
    p_user_id: event.userId,
    p_perfil_id: event.profileId,
    p_event_key: event.eventKey,
    p_fecha_hora: event.eventAt.toISOString(),
    p_canal: channel,
  });
  if (error || typeof data !== "number") return null;
  return data;
}

async function marcarEnvio(admin: ReturnType<typeof supabaseAdmin>, id: number, estado: "enviado" | "fallido") {
  await admin.from("recordatorios_enviados").update({
    estado,
    enviado_en: new Date().toISOString(),
  }).eq("id", id);
}

async function enviarRecordatorios(request: NextRequest) {
  if (!process.env.CRON_SECRET || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "El programador aún no está configurado." }, { status: 503, headers: noStore });
  }
  if (!isAuthorized(request)) return NextResponse.json({ error: "No autorizado." }, { status: 401, headers: noStore });

  const admin = supabaseAdmin();
  const now = new Date();
  const today = bogotaDate(now);
  const tomorrow = addDays(today, 1);
  const [appointments, medications] = await Promise.all([
    admin.from("citas").select("id,user_id,perfil_id,medico,fecha,hora,recordatorio,recordatorios_extra")
      .gte("fecha", today).lte("fecha", addDays(tomorrow, 1)).in("estado", ["programada", "confirmada"]),
    admin.from("medicamentos").select("id,user_id,perfil_id,nombre,dosis,unidad,horarios,fecha_inicio,fecha_fin")
      .eq("activo", true).lte("fecha_inicio", tomorrow)
      .or(`fecha_fin.is.null,fecha_fin.gte.${today}`),
  ]);
  if (appointments.error || medications.error) {
    return NextResponse.json({ error: "No se pudieron consultar los recordatorios." }, { status: 500, headers: noStore });
  }

  const events: Reminder[] = [];
  for (const appointment of appointments.data ?? []) {
    const eventAt = colombiaTime(appointment.fecha, appointment.hora);
    if (!eventAt) continue;
    const horaCita = hora12(String(appointment.hora).slice(0, 5));
    const conQuien = appointment.medico ? ` con ${appointment.medico}` : "";
    const minutos = MINUTOS_AVISO[appointment.recordatorio as string];
    events.push({
      userId: appointment.user_id,
      profileId: appointment.perfil_id,
      eventKey: `cita:${appointment.id}`,
      eventAt,
      detail: `Tienes una cita médica${conQuien} a las ${horaCita}.`,
      isMedication: false,
      path: `/citas/${appointment.id}`,
      ...(minutos !== undefined ? { deliverAt: new Date(eventAt.getTime() - minutos * 60_000) } : {}),
    });
    const extras = Array.isArray(appointment.recordatorios_extra) ? appointment.recordatorios_extra.slice(0, 5) : [];
    for (const extra of extras as { dia?: number; hora?: string }[]) {
      if (typeof extra?.hora !== "string" || !/^\d{2}:\d{2}$/.test(extra.hora)) continue;
      const fechaAviso = extra.dia === -1 ? addDays(appointment.fecha, -1) : appointment.fecha;
      const avisoAt = colombiaTime(fechaAviso, extra.hora);
      if (!avisoAt || avisoAt > eventAt) continue;
      events.push({
        userId: appointment.user_id,
        profileId: appointment.perfil_id,
        eventKey: `cita:${appointment.id}:aviso:${extra.dia === -1 ? "antes" : "dia"}:${extra.hora}`,
        eventAt: avisoAt,
        deliverAt: avisoAt,
        detail: `${extra.dia === -1 ? "Mañana" : "Hoy"} tienes cita médica${conQuien} a las ${horaCita}.`,
        isMedication: false,
        path: `/citas/${appointment.id}`,
      });
    }
  }
  for (const medication of medications.data ?? []) {
    for (const date of [today, tomorrow]) {
      if (date < medication.fecha_inicio || (medication.fecha_fin && date > medication.fecha_fin)) continue;
      for (const time of medication.horarios ?? []) {
        const eventAt = colombiaTime(date, time);
        if (!eventAt) continue;
        const timeLabel = time.slice(0, 5);
        events.push({
          userId: medication.user_id,
          profileId: medication.perfil_id,
          eventKey: `medicamento:${medication.id}:${timeLabel}`,
          eventAt,
          detail: `Es hora de ${medication.nombre}${medication.dosis ? `, ${medication.dosis} ${medication.unidad}` : ""}.`,
          isMedication: true,
          path: `/medicamentos/${medication.id}`,
          takeUrl: `/medicamentos/${medication.id}?accion=tomar&fecha=${date}&hora=${encodeURIComponent(timeLabel)}`,
        });
      }
    }
  }

  if (!events.length) return NextResponse.json({ ok: true, procesados: 0 }, { headers: noStore });
  // Nombre de cada persona de la familia, para que el aviso diga de quién es (p. ej. "Sofía: ...").
  const perfilIds = [...new Set(events.map((event) => event.profileId).filter(Boolean))];
  const perfilesR = perfilIds.length
    ? await admin.from("perfiles_familiares").select("id,nombre,es_titular").in("id", perfilIds)
    : { data: [] as { id: string; nombre: string; es_titular: boolean }[] };
  const deQuien = new Map((perfilesR.data ?? []).filter((p) => !p.es_titular).map((p) => [p.id, String(p.nombre).split(" ")[0]]));
  for (const event of events) {
    const n = event.profileId ? deQuien.get(event.profileId) : undefined;
    if (n) event.detail = `${n}: ${event.detail.replace(/\b[Tt]ienes\b/, (m) => (m[0] === "T" ? "Tiene" : "tiene")).replace(/^Es hora de/, "Es hora de darle")}`;
  }
  const userIds = [...new Set(events.map((event) => event.userId))];
  const [preferencesResult, subscriptionsResult, profilesResult] = await Promise.all([
    admin.from("preferencias").select("user_id,push_habilitado,correo_habilitado,mostrar_detalles_notificacion,anticipacion_minutos,silencio_desde,silencio_hasta").in("user_id", userIds),
    admin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth").in("user_id", userIds),
    admin.from("profiles").select("id,email").in("id", userIds),
  ]);
  if (preferencesResult.error || subscriptionsResult.error || profilesResult.error) {
    return NextResponse.json({ error: "No se pudieron cargar las preferencias de recordatorios." }, { status: 500, headers: noStore });
  }
  const preferences = new Map((preferencesResult.data ?? []).map((preference) => [preference.user_id, preference as Preference]));
  const subscriptions = new Map<string, PushSubscriptionRecord[]>();
  for (const row of subscriptionsResult.data ?? []) {
    const list = subscriptions.get(row.user_id) ?? [];
    list.push(row as PushSubscriptionRecord);
    subscriptions.set(row.user_id, list);
  }
  const emails = new Map((profilesResult.data ?? []).map((profile) => [profile.id, profile.email as string | null]));
  const pushReady = configurarWebPush();
  const baseUrl = safeSiteUrl();
  let processed = 0;
  let failures = 0;

  for (const event of events) {
    const preference = preferences.get(event.userId);
    if (!preference) continue;
    const deliverAt = event.deliverAt ?? makeReminderTime(event.eventAt, preference);
    if (!deliverAt || deliverAt > event.eventAt || now.getTime() < deliverAt.getTime() || now.getTime() - deliverAt.getTime() > 5 * 60_000) continue;
    const channels = [
      ...(preference.push_habilitado && pushReady ? ["push" as const] : []),
      ...(preference.correo_habilitado && baseUrl && emails.get(event.userId) ? ["correo" as const] : []),
    ];
    for (const channel of channels) {
      const deliveryId = await reclamarEnvio(admin, event, channel);
      if (!deliveryId) continue;
      try {
        const message = preference.mostrar_detalles_notificacion ? event.detail : "Es hora de tu recordatorio en Mi Salud";
        if (channel === "push") {
          let deliveredToDevice = 0;
          for (const subscription of subscriptions.get(event.userId) ?? []) {
            try {
              await enviarWebPush(subscription, {
                body: message,
                url: event.path,
                ...(event.takeUrl ? {
                  takeUrl: event.takeUrl,
                  actions: [{ action: "marcar-tomada", title: "Marcar como tomada" }],
                } : {}),
              });
              await admin.from("push_subscriptions").update({ ultimo_envio: new Date().toISOString() })
                .eq("user_id", event.userId).eq("endpoint", subscription.endpoint);
              deliveredToDevice++;
            } catch (error) {
              if (suscripcionCaducada(error)) {
                await admin.from("push_subscriptions").delete().eq("user_id", event.userId).eq("endpoint", subscription.endpoint);
              }
            }
          }
          if (deliveredToDevice === 0) throw new Error("No hay dispositivos push disponibles.");
        } else {
          const userEmail = emails.get(event.userId);
          if (!userEmail || !baseUrl) throw new Error("No se pudo preparar el correo.");
          const token = crearTokenCancelacion(event.userId);
          const unsubscribeUrl = `${baseUrl}/api/notificaciones/cancelar?token=${encodeURIComponent(token)}`;
          await enviarCorreoRecordatorio(userEmail, preference.mostrar_detalles_notificacion ? event.detail : null, unsubscribeUrl);
        }
        await marcarEnvio(admin, deliveryId, "enviado");
        processed++;
      } catch {
        await marcarEnvio(admin, deliveryId, "fallido");
        failures++;
      }
    }
  }
  return NextResponse.json({ ok: true, procesados: processed, fallidos: failures }, { headers: noStore });
}

export async function GET(request: NextRequest) {
  return enviarRecordatorios(request);
}

export async function POST(request: NextRequest) {
  return enviarRecordatorios(request);
}
