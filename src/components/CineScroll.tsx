"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

type Particula = "pastilla" | "punto" | IconName;
type Ficha = {
  clave: string;
  palabra: string;
  titulo: string;
  texto: string;
  img: string[];
  alt: string;
  particulas: Particula[];
};

const FICHAS: Ficha[] = [
  { clave: "Citas", palabra: "CITAS", titulo: "Ninguna cita se te pasa.", texto: "Guarda fecha, hora, médico y lugar. Pon varios avisos: uno en la mañana y otro antes de salir.", img: ["/3d/calendario.webp"], alt: "Calendario con una cita confirmada", particulas: ["aviso", "punto", "confirmar", "pastilla", "aviso", "punto"] },
  { clave: "Medicamentos", palabra: "PASTILLAS", titulo: "Cada dosis, a su hora.", texto: "Te llega el aviso al celular y la marcas como tomada con un toque. Te dice cuándo se están acabando.", img: ["/3d/pastillero.webp"], alt: "Pastillero semanal con pastillas de colores", particulas: ["pastilla", "pastilla", "punto", "pastilla", "confirmar", "pastilla"] },
  { clave: "Presión y azúcar", palabra: "CONTROL", titulo: "Tus controles, en orden.", texto: "Anota presión, azúcar, peso y más. Mira cómo vas en gráficas fáciles de entender.", img: ["/3d/corazon.webp"], alt: "Corazón sonriente con línea de pulso", particulas: ["salud", "punto", "medicion", "salud", "punto", "medicion"] },
  { clave: "Familia", palabra: "FAMILIA", titulo: "Cuida a toda la familia.", texto: "Crea un perfil para tu mamá, tu papá o tus abuelos y manéjalos desde tu misma cuenta.", img: ["/3d/abuela.webp", "/3d/cuidador.webp"], alt: "Abuelita y su nieto cuidador", particulas: ["salud", "punto", "usuarios", "punto", "salud", "confirmar"] },
  { clave: "Compartir", palabra: "COMPARTIR", titulo: "Que nadie se quede sin saber.", texto: "Comparte una cita o un medicamento por WhatsApp y le queda en el calendario de quien acompaña.", img: ["/3d/celular.webp"], alt: "Celular con un recordatorio confirmado", particulas: ["whatsapp", "punto", "cita", "aviso", "whatsapp", "punto"] },
  { clave: "Emergencia", palabra: "EMERGENCIA", titulo: "Lista para cuando más importa.", texto: "Alergias, medicamentos y a quién llamar en una ficha con QR. Y un resumen en PDF para el médico.", img: ["/3d/emergencia.webp"], alt: "Ficha médica de emergencia", particulas: ["telefono", "punto", "salud", "documento", "punto", "telefono"] },
];

// Lugar y recorrido de cada cosa que vuela alrededor del protagonista (en % del escenario).
const VUELO = [
  { x: 8, y: 18, dx: -40, dy: -60, r: -25, s: 1 },
  { x: 84, y: 12, dx: 50, dy: -40, r: 30, s: 0.7 },
  { x: 90, y: 62, dx: 60, dy: 30, r: -15, s: 1.1 },
  { x: 4, y: 70, dx: -50, dy: 50, r: 20, s: 0.9 },
  { x: 70, y: 88, dx: 20, dy: 70, r: -35, s: 0.8 },
  { x: 26, y: 92, dx: -30, dy: 60, r: 15, s: 0.6 },
];

export function CineScroll() {
  const ref = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const el = ref.current, p = pin.current;
    if (!el || !p) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const recorrido = Math.max(1, r.height - window.innerHeight);
      const avance = Math.min(1, Math.max(0, -r.top / recorrido));
      const pos = avance * FICHAS.length;
      const i = Math.min(FICHAS.length - 1, Math.floor(pos));
      p.style.setProperty("--l", String(Math.min(1, pos - i)));
      p.style.setProperty("--p", String(avance));
      setIdx((prev) => (prev === i ? prev : i));
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); cancelAnimationFrame(raf); };
  }, []);

  function mover(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  }
  function soltar(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty("--mx", "0");
    e.currentTarget.style.setProperty("--my", "0");
  }

  function irA(i: number) {
    const el = ref.current;
    if (!el) return;
    const recorrido = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (recorrido * (i + 0.35)) / FICHAS.length;
    window.scrollTo({ top, behavior: "smooth" });
  }

  const f = FICHAS[idx];
  return (
    <section ref={ref} className="cine" id="funciones" aria-label="Funciones de Mi Salud">
      <div ref={pin} className="cine-pin" data-ficha={idx} onPointerMove={mover} onPointerLeave={soltar}>
        <ol className="sr-only">
          {FICHAS.map((x) => <li key={x.clave}><b>{x.clave}:</b> {x.titulo} {x.texto}</li>)}
        </ol>
        <div className="cine-palabra" aria-hidden="true"><span key={f.palabra}>{f.palabra}</span></div>

        <div className="cine-texto">
          <p className="cine-num"><b>{String(idx + 1).padStart(2, "0")}</b> / {String(FICHAS.length).padStart(2, "0")} <span>{f.clave}</span></p>
          <h2 key={`t${idx}`} aria-hidden="true">
            {f.titulo.split(" ").map((w, j) => <span key={j} className="cine-palabra-t" style={{ animationDelay: `${j * 0.06}s` }}>{w}</span>)}
          </h2>
          <p key={`d${idx}`} className="cine-desc" aria-hidden="true">{f.texto}</p>
          <Link className="h3d-cta cine-cta" href="/login?modo=crear"><span>Crear cuenta gratis</span><i><Icon name="derecha" size={22} /></i></Link>
        </div>

        <div className="cine-escena">
          <div className="cine-halo" aria-hidden="true" />
          {FICHAS.map((x, i) => (
            <div key={x.clave} className={`cine-prota${i === idx ? " act" : i < idx ? " paso" : ""}${x.img.length > 1 ? " doble" : ""}`} aria-hidden={i !== idx}>
              <span className="cine-obj">
              {x.img.map((src, j) => (
                <Image key={src} src={src} alt={j === 0 ? x.alt : ""} width={520} height={520} sizes="(max-width: 640px) 70vw, 420px" loading={Math.abs(i - idx) <= 1 ? "eager" : "lazy"} decoding="async" />
              ))}
              </span>
            </div>
          ))}
          {VUELO.map((v, j) => {
            const tipo = f.particulas[j];
            return (
              <span
                key={`${idx}-${j}`}
                className={`cine-part${tipo === "pastilla" ? " pastilla" : tipo === "punto" ? " punto" : ""}`}
                style={{ left: `${v.x}%`, top: `${v.y}%`, ["--dx" as string]: `${v.dx}px`, ["--dy" as string]: `${v.dy}px`, ["--r" as string]: `${v.r}deg`, ["--s" as string]: v.s, ["--d" as string]: `${j * 0.07}s` }}
                aria-hidden="true"
              >
                {tipo !== "pastilla" && tipo !== "punto" && <Icon name={tipo} size={22} />}
              </span>
            );
          })}
        </div>

        <nav className="cine-indice" aria-label="Ir a una función">
          {FICHAS.map((x, i) => (
            <button key={x.clave} type="button" className={i === idx ? "act" : ""} onClick={() => irA(i)} aria-current={i === idx}>
              <small>{String(i + 1).padStart(2, "0")}</small>{x.clave}
            </button>
          ))}
        </nav>

        <div className="cine-puntos" aria-hidden="true">{FICHAS.map((x, i) => <i key={x.clave} className={i === idx ? "act" : ""} />)}</div>
        {idx === FICHAS.length - 1 && <Link className="h3d-cta cine-cta-cel" href="/login?modo=crear"><span>Crear cuenta gratis</span><i><Icon name="derecha" size={22} /></i></Link>}
        <div className="cine-barra" aria-hidden="true"><i /></div>
        <p className="cine-pista" aria-hidden="true"><Icon name="abajo" size={16} />Baja para ver la siguiente</p>
      </div>
    </section>
  );
}
