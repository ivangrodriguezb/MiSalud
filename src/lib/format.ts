const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hoy = () => iso(new Date());
export const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const suma = (s: string, dias: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + dias);
  return iso(d);
};
export const hhmm = (h?: string | null) => (h ? h.slice(0, 5) : "");
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MES_L = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const DIA_L = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
export const mesCorto = (i: number) => MES[i];
export const mesLargo = (i: number) => MES_L[i];
export const diaLargo = (d: Date) => DIA_L[d.getDay()];
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const fechaCorta = (s: string) => { const d = parse(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
export const fechaLarga = (s: string) => { const d = parse(s); return `${d.getDate()} de ${MES_L[d.getMonth()]} de ${d.getFullYear()}`; };
export const encabezadoDia = (s: string) => { const d = parse(s); return `${DIA_L[d.getDay()]}, ${d.getDate()} de ${MES_L[d.getMonth()]}`.toUpperCase(); };
export const diaMes = (s: string) => { const d = parse(s); return `${d.getDate()} de ${MES_L[d.getMonth()]}`; };
export const cuando = (fecha: string, hora?: string | null) => {
  const h = hora ? `, ${hhmm(hora)}` : "";
  if (fecha === hoy()) return `Hoy${h}`;
  return `${fechaCorta(fecha)}${h}`;
};
export const fechaHora = (ts: string) => {
  const d = new Date(ts);
  return `${d.getDate()} ${MES[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const edad = (s?: string | null) => (s ? `${fechaLarga(s)}` : "—");
export const estadoCita: Record<string, string> = {
  programada: "Programada", confirmada: "✓ Confirmada", realizada: "Realizada", cancelada: "Cancelada",
};
export const toLocalInput = (d = new Date()) => `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
