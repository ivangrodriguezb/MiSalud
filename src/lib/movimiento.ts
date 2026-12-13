// Utilidades de movimiento compartidas: respeta "Reducir movimiento" y celulares de pocos recursos.

export function movimientoReducido(): boolean {
  if (typeof window === "undefined") return true;
  return document.documentElement.dataset.movimiento === "reducido"
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Celular o equipo con poca memoria o pocos núcleos: se usa la versión liviana. */
export function equipoLiviano(): boolean {
  if (typeof navigator === "undefined") return true;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (nav.deviceMemory !== undefined && nav.deviceMemory <= 2)
    || (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2)
    || Boolean(nav.connection?.saveData);
}

const COLORES = ["#acf52f", "#ffd23f", "#e0702a", "#16968a", "#2f6fc4", "#ffffff", "#c9473d"];

/** Lluvia de confeti liviana en un canvas temporal. No hace nada si el usuario redujo el movimiento. */
export function lanzarConfeti(opciones: { x?: number; y?: number; cantidad?: number } = {}) {
  if (typeof window === "undefined" || movimientoReducido()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "mx-confeti";
  canvas.setAttribute("aria-hidden", "true");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  ctx.scale(dpr, dpr);

  const ox = opciones.x ?? w / 2, oy = opciones.y ?? h * 0.42;
  const n = Math.round((opciones.cantidad ?? 140) * (equipoLiviano() ? 0.5 : 1));
  const piezas = Array.from({ length: n }, () => {
    const ang = Math.random() * Math.PI * 2, vel = 6 + Math.random() * 11;
    return {
      x: ox, y: oy,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 7,
      g: 0.32 + Math.random() * 0.12,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 7, h: 9 + Math.random() * 9,
      c: COLORES[Math.floor(Math.random() * COLORES.length)],
      forma: Math.random() < 0.3 ? "circulo" : "tira",
    };
  });
  const inicio = performance.now(), dura = 2200;
  const paso = (t: number) => {
    const e = t - inicio;
    ctx.clearRect(0, 0, w, h);
    const alfa = e > dura - 500 ? Math.max(0, (dura - e) / 500) : 1;
    for (const p of piezas) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.forma === "circulo") { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.scale(1, Math.cos(p.r * 3)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    }
    if (e < dura) requestAnimationFrame(paso); else canvas.remove();
  };
  requestAnimationFrame(paso);
}
