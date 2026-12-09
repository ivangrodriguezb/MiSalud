import { decodificar, icsDe } from "@/lib/compartir";

export async function GET(request: Request) {
  const r = decodificar(new URL(request.url).searchParams.get("d"));
  if (!r) return new Response("Enlace no válido", { status: 400 });
  return new Response(icsDe(r), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${r.t === "cita" ? "cita" : "medicamento"}-mi-salud.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
