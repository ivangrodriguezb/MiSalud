import { fechaCorta, iso } from "@/lib/format";
import type { Medicion } from "@/lib/agenda";

export function GraficaPresion({ datos }: { datos: Medicion[] }) {
  const pts = [...datos].sort((a, b) => a.medido_en.localeCompare(b.medido_en)).slice(-8);
  const W = 340, H = 190, L = 34, R = 10, T = 10, B = 26;
  const y = (v: number) => T + (1 - (v - 60) / 90) * (H - T - B);
  const x = (i: number) => L + (pts.length === 1 ? (W - L - R) / 2 : (i / (pts.length - 1)) * (W - L - R));
  const linea = (k: "sistolica" | "diastolica") => pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p[k] ?? 0)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfica de presión arterial" className="grafica">
      {[60, 90, 120, 150].map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#d5e0cd" /><text x={L - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#4e6152">{v}</text></g>
      ))}
      {pts.length > 0 && <>
        <path d={linea("sistolica")} fill="none" stroke="#34621e" strokeWidth="2.5" />
        <path d={linea("diastolica")} fill="none" stroke="#34621e" strokeWidth="2" strokeDasharray="5 4" />
        {pts.map((p, i) => (
          <g key={p.id}>
            <circle cx={x(i)} cy={y(p.sistolica ?? 0)} r="4" fill="#34621e" />
            <circle cx={x(i)} cy={y(p.diastolica ?? 0)} r="3.5" fill="#fff" stroke="#34621e" strokeWidth="2" />
            <text x={x(i)} y={H - 8} fontSize="10" textAnchor="middle" fill="#4e6152">{fechaCorta(iso(new Date(p.medido_en)))}</text>
          </g>
        ))}
      </>}
    </svg>
  );
}
