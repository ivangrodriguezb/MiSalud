"use client";

type Animo = "normal" | "triste" | "feliz";

/**
 * Mascota de Mi Salud: un corazón con ojos que mira lo que escribes,
 * se tapa los ojos cuando escribes la contraseña y espía si la muestras.
 */
export function MascotaCorazon({ mirada = 0, atento = false, tapar = false, espiar = false, animo = "normal" }:
  { mirada?: number; atento?: boolean; tapar?: boolean; espiar?: boolean; animo?: Animo }) {
  const mx = atento ? Math.max(-1, Math.min(1, mirada)) * 5 : 0;
  const my = atento ? 4 : 0;
  const boca = animo === "triste" ? "M50 78 Q60 70 70 78" : animo === "feliz" ? "M47 72 Q60 88 73 72" : "M50 74 Q60 82 70 74";
  return (
    <div className={`mascota${tapar ? " tapa" : ""}${espiar ? " espia" : ""} animo-${animo}`} aria-hidden="true">
      <svg viewBox="0 0 120 112" width="104" height="97">
        <defs>
          <linearGradient id="mcCuerpo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fe08f" />
            <stop offset=".55" stopColor="#3fb36f" /><stop offset="1" stopColor="#1f7a52" />
          </linearGradient>
          <radialGradient id="mcBrillo" cx=".3" cy=".25" r=".5">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="mc-sombra" cx="60" cy="108" rx="30" ry="4" fill="#0b2a1d" opacity=".18" />
        <g className="mc-cuerpo">
          <path d="M60 104 C24 80 6 60 6 36 C6 18 20 6 36 6 C47 6 55 12 60 21 C65 12 73 6 84 6 C100 6 114 18 114 36 C114 60 96 80 60 104Z" fill="url(#mcCuerpo)" />
          <path d="M60 104 C24 80 6 60 6 36 C6 18 20 6 36 6 C47 6 55 12 60 21 C65 12 73 6 84 6 C100 6 114 18 114 36 C114 60 96 80 60 104Z" fill="url(#mcBrillo)" />
          <circle cx="30" cy="62" r="7" fill="#ff8a7a" opacity=".55" />
          <circle cx="90" cy="62" r="7" fill="#ff8a7a" opacity=".55" />
          <g className="mc-ojos">
            <ellipse cx="42" cy="48" rx="11" ry="12.5" fill="#fff" />
            <ellipse cx="78" cy="48" rx="11" ry="12.5" fill="#fff" />
            <g style={{ transform: `translate(${mx}px, ${my}px)` }} className="mc-pupilas">
              <circle cx="42" cy="49" r="5.6" fill="#133d31" />
              <circle cx="78" cy="49" r="5.6" fill="#133d31" />
              <circle cx="44" cy="46.5" r="1.8" fill="#fff" />
              <circle cx="80" cy="46.5" r="1.8" fill="#fff" />
            </g>
            <rect className="mc-parpado" x="28" y="34" width="64" height="0" fill="#2b8a66" />
          </g>
          <path d={boca} stroke="#133d31" strokeWidth="3.4" fill={animo === "feliz" ? "#c9473d" : "none"} strokeLinecap="round" />
        </g>
        <g className="mc-mano izq"><ellipse cx="42" cy="49" rx="15" ry="12" fill="#acf52f" stroke="#7fbf1c" strokeWidth="2" /></g>
        <g className="mc-mano der"><ellipse cx="78" cy="49" rx="15" ry="12" fill="#acf52f" stroke="#7fbf1c" strokeWidth="2" /></g>
      </svg>
    </div>
  );
}
