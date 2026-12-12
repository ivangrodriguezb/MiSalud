import type { Cita } from "@/lib/agenda";

// Exporta citas a calendarios (Google, iPhone, Outlook) sin depender de conexiones externas.
// Por privacidad solo se comparte un título genérico, la fecha, la hora y el lugar.

const pad = (n: number) => String(n).padStart(2, "0");

function inicioFin(c: Cita) {
  const [y, m, d] = c.fecha.split("-").map(Number);
  const [hh, mm] = (c.hora || "08:00").slice(0, 5).split(":").map(Number);
  const inicio = new Date(y, m - 1, d, hh, mm);
  const fin = new Date(inicio.getTime() + 60 * 60 * 1000);
  return { inicio, fin };
}

const local = (f: Date) => `${f.getFullYear()}${pad(f.getMonth() + 1)}${pad(f.getDate())}T${pad(f.getHours())}${pad(f.getMinutes())}00`;
const escapar = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
/** Una cita puede llevar el nombre de la persona de la familia a la que pertenece. */
export type CitaExport = Cita & { para?: string };
const tituloCita = (c: CitaExport) => (c.para ? `Cita médica de ${c.para}` : "Cita médica");
const lugar = (c: Cita) => [c.institucion, c.direccion].filter(Boolean).join(", ");

export function enlaceGoogleCalendar(c: CitaExport) {
  const { inicio, fin } = inicioFin(c);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: tituloCita(c),
    dates: `${local(inicio)}/${local(fin)}`,
    ctz: "America/Bogota",
    details: "Recordatorio creado desde Mi Salud.",
  });
  const l = lugar(c);
  if (l) params.set("location", l);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function archivoIcs(citas: CitaExport[]) {
  const ahora = new Date();
  const stamp = `${ahora.getUTCFullYear()}${pad(ahora.getUTCMonth() + 1)}${pad(ahora.getUTCDate())}T${pad(ahora.getUTCHours())}${pad(ahora.getUTCMinutes())}00Z`;
  const eventos = citas.map((c) => {
    const { inicio, fin } = inicioFin(c);
    const l = lugar(c);
    return [
      "BEGIN:VEVENT",
      `UID:${c.id}@mi-salud`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Bogota:${local(inicio)}`,
      `DTEND;TZID=America/Bogota:${local(fin)}`,
      `SUMMARY:${escapar(tituloCita(c))}`,
      l ? `LOCATION:${escapar(l)}` : "",
      "DESCRIPTION:Recordatorio creado desde Mi Salud.",
      "BEGIN:VALARM",
      "TRIGGER:-PT1H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapar(tituloCita(c))} en 1 hora`,
      "END:VALARM",
      "END:VEVENT",
    ].filter(Boolean).join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mi Salud//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Mi Salud", ...eventos, "END:VCALENDAR"].join("\r\n");
}

export function descargarIcs(citas: CitaExport[], nombre = "mi-salud-citas.ics") {
  const blob = new Blob([archivoIcs(citas)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
