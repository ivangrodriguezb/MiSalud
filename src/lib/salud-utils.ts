import type { Medicamento } from "@/lib/agenda";

/** Saca un número de teléfono del texto libre del contacto de emergencia ("Ana · 300 123 4567"). */
export function telefonoDe(texto?: string | null): string | null {
  if (!texto) return null;
  const m = texto.match(/\+?\d[\d\s().-]{6,}\d/);
  if (!m) return null;
  const limpio = m[0].replace(/[^\d+]/g, "");
  return limpio.length >= 7 ? limpio : null;
}

export function nombreContacto(texto?: string | null): string {
  if (!texto) return "";
  return texto.replace(/\+?\d[\d\s().-]{6,}\d/, "").replace(/[·,\-–]+\s*$/, "").trim();
}

/** Días que alcanza el medicamento según la cantidad registrada y las tomas al día. */
export function diasRestantes(m: Medicamento): number | null {
  if (m.cantidad == null) return null;
  const porDia = Math.max(1, (m.horarios ?? []).length);
  return Math.floor(m.cantidad / porDia);
}

export const necesitaReposicion = (m: Medicamento) => {
  const d = diasRestantes(m);
  return d != null && d <= 7;
};
