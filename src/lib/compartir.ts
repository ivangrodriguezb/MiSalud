import type { Cita, Medicamento } from "@/lib/agenda";

// Recordatorio que se comparte por enlace. Viaja dentro del mismo enlace (no se guarda en ningún servidor),
// así la persona que lo recibe no necesita cuenta: lo abre y lo agrega a su propio calendario.
export type Recordatorio = {
  t: "cita" | "med";
  n: string; // qué es: "Cita con el cardiólogo" o "Losartán 50 mg"
  para?: string; // para quién es el recordatorio
  f: string; // fecha de inicio AAAA-MM-DD
  h: string[]; // horas HH:MM
  fin?: string; // último día (solo medicamentos)
  l?: string; // lugar
  de?: string; // indicaciones
};

const pad = (n: number) => String(n).padStart(2, "0");
const corto = (s: string | null | undefined, max: number) => (s ?? "").trim().slice(0, max);
const hhmm = (h: string) => (h || "08:00").slice(0, 5);
const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

export function desdeCita(c: Cita, para?: string | null): Recordatorio {
  const n = c.motivo ? corto(c.motivo, 80) : `Cita médica${c.especialidad ? ` · ${c.especialidad}` : ""}`;
  return {
    t: "cita",
    n,
    para: corto(para, 60) || undefined,
    f: c.fecha,
    h: [hhmm(c.hora)],
    l: corto([c.institucion, c.direccion].filter(Boolean).join(", "), 140) || undefined,
    de: corto([c.medico ? `Con ${c.medico}` : "", c.observaciones ?? ""].filter(Boolean).join(". "), 240) || undefined,
  };
}

export function desdeMedicamento(m: Medicamento, para?: string | null): Recordatorio {
  const hoy = hoyLocal();
  return {
    t: "med",
    n: corto(`${m.nombre}${m.dosis != null ? ` ${m.dosis} ${m.unidad}` : ""}`, 80),
    para: corto(para, 60) || undefined,
    f: m.fecha_inicio && m.fecha_inicio > hoy ? m.fecha_inicio : hoy,
    h: (m.horarios ?? []).map(hhmm).slice(0, 8),
    fin: m.fecha_fin || undefined,
    de: corto(m.instrucciones, 240) || undefined,
  };
}

// Texto -> enlace seguro (base64 de URL) y de vuelta, funciona en el navegador y en el servidor.
export function codificar(r: Recordatorio) {
  const bytes = new TextEncoder().encode(JSON.stringify(r));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodificar(s: string | null | undefined): Recordatorio | null {
  if (!s || s.length > 3000) return null;
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const r = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)))) as Recordatorio;
    const fecha = /^\d{4}-\d{2}-\d{2}$/;
    if ((r.t !== "cita" && r.t !== "med") || typeof r.n !== "string" || !fecha.test(r.f)) return null;
    if (!Array.isArray(r.h) || !r.h.length || !r.h.every((h) => /^\d{2}:\d{2}$/.test(h))) return null;
    if (r.fin && !fecha.test(r.fin)) return null;
    return { t: r.t, n: corto(r.n, 80), para: corto(r.para, 60) || undefined, f: r.f, h: r.h.slice(0, 8), fin: r.fin, l: corto(r.l, 140) || undefined, de: corto(r.de, 240) || undefined };
  } catch {
    return null;
  }
}

export const enlaceCompartir = (origen: string, r: Recordatorio) => `${origen}/compartir?d=${codificar(r)}`;

export function tituloEvento(r: Recordatorio) {
  const base = r.t === "cita" ? r.n : `Tomar ${r.n}`;
  return r.para ? `${base} (${r.para})` : base;
}

const compacto = (fecha: string, hora: string) => `${fecha.replace(/-/g, "")}T${hora.replace(":", "")}00`;
function sumarMinutos(fecha: string, hora: string, min: number) {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d, hh, mm + min));
  return `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`;
}
// Último instante del día final en Colombia (UTC-5), en UTC, como piden los calendarios.
function hastaUtc(fin: string) {
  const [y, m, d] = fin.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + 1, 4, 59, 59));
  return `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T045959Z`;
}
const regla = (r: Recordatorio) => (r.t === "med" ? `RRULE:FREQ=DAILY${r.fin ? `;UNTIL=${hastaUtc(r.fin)}` : ""}` : "");
const duracion = (r: Recordatorio) => (r.t === "cita" ? 60 : 15);
const detalle = (r: Recordatorio) => [r.de, "Recordatorio compartido desde Mi Salud."].filter(Boolean).join("\n");

export function enlacesGoogle(r: Recordatorio) {
  return r.h.map((hora) => {
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: tituloEvento(r),
      dates: `${compacto(r.f, hora)}/${sumarMinutos(r.f, hora, duracion(r))}`,
      ctz: "America/Bogota",
      details: detalle(r),
    });
    if (r.l) p.set("location", r.l);
    const rr = regla(r);
    if (rr) p.set("recur", rr);
    return { hora, url: `https://calendar.google.com/calendar/render?${p.toString()}` };
  });
}

const escapar = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function icsDe(r: Recordatorio) {
  const ahora = new Date();
  const stamp = `${ahora.getUTCFullYear()}${pad(ahora.getUTCMonth() + 1)}${pad(ahora.getUTCDate())}T${pad(ahora.getUTCHours())}${pad(ahora.getUTCMinutes())}00Z`;
  const eventos = r.h.map((hora, i) => [
    "BEGIN:VEVENT",
    `UID:${r.t}-${r.f}-${hora.replace(":", "")}-${i}-${stamp}@mi-salud`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=America/Bogota:${compacto(r.f, hora)}`,
    `DTEND;TZID=America/Bogota:${sumarMinutos(r.f, hora, duracion(r))}`,
    regla(r),
    `SUMMARY:${escapar(tituloEvento(r))}`,
    r.l ? `LOCATION:${escapar(r.l)}` : "",
    `DESCRIPTION:${escapar(detalle(r))}`,
    "BEGIN:VALARM",
    r.t === "cita" ? "TRIGGER:-PT1H" : "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapar(tituloEvento(r))}`,
    "END:VALARM",
    "END:VEVENT",
  ].filter(Boolean).join("\r\n"));
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mi Salud//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:America/Bogota", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0500", "TZNAME:COT", "END:STANDARD", "END:VTIMEZONE",
    ...eventos, "END:VCALENDAR",
  ].join("\r\n");
}
