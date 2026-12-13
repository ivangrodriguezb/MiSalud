"use client";
import { useEffect } from "react";
import { equipoLiviano, lanzarConfeti, movimientoReducido } from "@/lib/movimiento";

/** Divide un texto en palabras que suben una tras otra cuando aparecen en pantalla. */
export function Palabras({ texto, desde = 0, clase }: { texto: string; desde?: number; clase?: string }) {
  return (
    <>
      {texto.split(" ").map((p, i) => (
        <span key={i} className={`mx-palabra${clase ? ` ${clase}` : ""}`} style={{ ["--i" as string]: desde + i }}>
          <span>{p}</span>
        </span>
      ))}
    </>
  );
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const limitar = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Todo el movimiento de la portada. Se monta una vez y trabaja sobre el HTML ya pintado. */
export function MovimientoPortada() {
  useEffect(() => {
    const raiz = document.documentElement;
    const quieto = movimientoReducido();
    const liviano = equipoLiviano();
    const finoPuntero = window.matchMedia("(pointer: fine)").matches;
    raiz.classList.add("mx-on");
    if (liviano) raiz.classList.add("mx-liviano");
    const limpiar: Array<() => void> = [];

    // Títulos: las palabras suben cuando el título entra en pantalla.
    const titulos = Array.from(document.querySelectorAll<HTMLElement>("[data-palabras]"));
    const obsTitulos = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("mx-ver"); obsTitulos.unobserve(e.target); }
    }), { threshold: 0.3 });
    titulos.forEach((t) => (quieto ? t.classList.add("mx-ver") : obsTitulos.observe(t)));
    limpiar.push(() => obsTitulos.disconnect());

    // Partes que se animan al verse (comparación, candado, pasos).
    const vistos = Array.from(document.querySelectorAll<HTMLElement>("[data-mx-ver]"));
    const obsVer = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("mx-ver"); obsVer.unobserve(e.target); }
    }), { threshold: 0.35 });
    vistos.forEach((t) => (quieto ? t.classList.add("mx-ver") : obsVer.observe(t)));
    limpiar.push(() => obsVer.disconnect());

    if (quieto) return () => { limpiar.forEach((f) => f()); raiz.classList.remove("mx-on", "mx-liviano"); };

    const hero = document.querySelector<HTMLElement>(".h3d-hero");
    const pasos = document.querySelector<HTMLElement>(".lx-steps");
    const track = document.querySelector<HTMLElement>(".lx-marquee-track");
    const cta = document.querySelector<HTMLElement>(".lx-cta");

    // Puntero global (para la aurora, el cursor y el brillo).
    const puntero = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.4, sx: window.innerWidth * 0.7, sy: window.innerHeight * 0.4, activo: false };
    const mover = (e: PointerEvent) => {
      puntero.x = e.clientX; puntero.y = e.clientY; puntero.activo = true;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    limpiar.push(() => window.removeEventListener("pointermove", mover));

    // ---------- Aurora viva detrás de la portada ----------
    const canvas = document.querySelector<HTMLCanvasElement>(".mx-aurora");
    const ctx = canvas?.getContext("2d") ?? null;
    let heroVisible = true;
    if (hero) {
      const obsHero = new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }, { threshold: 0 });
      obsHero.observe(hero);
      limpiar.push(() => obsHero.disconnect());
    }
    const manchas = [
      { c: "172,245,47", r: 0.42, vx: 0.11, vy: 0.07, fx: 0.72, fy: 0.35, a: 0.26 },
      { c: "255,210,63", r: 0.38, vx: 0.08, vy: 0.13, fx: 0.25, fy: 0.75, a: 0.14 },
      { c: "22,150,138", r: 0.6, vx: 0.05, vy: 0.09, fx: 0.4, fy: 0.2, a: 0.32 },
      { c: "224,112,42", r: 0.3, vx: 0.13, vy: 0.06, fx: 0.88, fy: 0.85, a: 0.12 },
      { c: "47,111,196", r: 0.45, vx: 0.07, vy: 0.1, fx: 0.08, fy: 0.15, a: 0.2 },
    ];
    function pintarAurora(t: number) {
      if (!canvas || !ctx || !hero) return;
      const W = canvas.width, H = canvas.height;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#175a3e"; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      const b = hero.getBoundingClientRect();
      const px = limitar((puntero.sx - b.left) / b.width), py = limitar((puntero.sy - b.top) / b.height);
      manchas.forEach((m, i) => {
        let x = (m.fx + Math.sin(t * m.vx + i) * 0.22) * W;
        let y = (m.fy + Math.cos(t * m.vy + i * 2) * 0.2) * H;
        if (i === 0) { x = lerp(x, px * W, 0.55); y = lerp(y, py * H, 0.55); }
        const r = m.r * Math.max(W, H);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${m.c},${m.a})`); g.addColorStop(1, `rgba(${m.c},0)`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
    }

    // ---------- Corazón que se gira al arrastrarlo ----------
    const giro = document.querySelector<HTMLElement>(".mx-giro");
    const estadoGiro = { ang: 0, vel: liviano ? 0 : 0.6, arrastrando: false, ultimoX: 0, ultimoT: 0, inclina: 0 };
    if (giro) {
      const bajar = (e: PointerEvent) => {
        estadoGiro.arrastrando = true; estadoGiro.ultimoX = e.clientX; estadoGiro.ultimoT = performance.now();
        giro.setPointerCapture(e.pointerId); giro.classList.add("agarrado");
        giro.querySelector(".mx-giro-pista")?.classList.add("oculta");
      };
      const arrastrar = (e: PointerEvent) => {
        if (!estadoGiro.arrastrando) return;
        const now = performance.now(), dx = e.clientX - estadoGiro.ultimoX;
        estadoGiro.ang += dx * 0.9;
        estadoGiro.vel = dx / Math.max(8, now - estadoGiro.ultimoT) * 16;
        estadoGiro.ultimoX = e.clientX; estadoGiro.ultimoT = now;
      };
      const soltar = (e: PointerEvent) => {
        if (!estadoGiro.arrastrando) return;
        estadoGiro.arrastrando = false; giro.classList.remove("agarrado");
        if (Math.abs(estadoGiro.vel) > 18) {
          const r = giro.getBoundingClientRect();
          lanzarConfeti({ x: r.left + r.width / 2, y: r.top + r.height / 2, cantidad: 60 });
        }
        try { giro.releasePointerCapture(e.pointerId); } catch { /* ya liberado */ }
      };
      const teclado = (e: KeyboardEvent) => {
        if (e.key === "ArrowLeft") { estadoGiro.vel -= 8; e.preventDefault(); }
        if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") { estadoGiro.vel += 8; e.preventDefault(); }
      };
      giro.addEventListener("pointerdown", bajar);
      giro.addEventListener("pointermove", arrastrar);
      giro.addEventListener("pointerup", soltar);
      giro.addEventListener("pointercancel", soltar);
      giro.addEventListener("keydown", teclado);
      limpiar.push(() => {
        giro.removeEventListener("pointerdown", bajar); giro.removeEventListener("pointermove", arrastrar);
        giro.removeEventListener("pointerup", soltar); giro.removeEventListener("pointercancel", soltar);
        giro.removeEventListener("keydown", teclado);
      });
    }

    // ---------- Botones magnéticos y tarjetas con relieve ----------
    const imanes = finoPuntero ? Array.from(document.querySelectorAll<HTMLElement>("[data-iman]")) : [];
    const tarjetas = finoPuntero ? Array.from(document.querySelectorAll<HTMLElement>("[data-relieve]")) : [];
    tarjetas.forEach((t) => {
      const mov = (e: PointerEvent) => {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty("--rx", `${(0.5 - y) * 10}deg`); t.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
        t.style.setProperty("--gx", `${x * 100}%`); t.style.setProperty("--gy", `${y * 100}%`);
        t.classList.add("mx-relieve-on");
      };
      const fuera = () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); t.classList.remove("mx-relieve-on"); };
      t.addEventListener("pointermove", mov); t.addEventListener("pointerleave", fuera);
      limpiar.push(() => { t.removeEventListener("pointermove", mov); t.removeEventListener("pointerleave", fuera); });
    });

    // ---------- Cursor acompañante (solo computador) ----------
    let cursor: HTMLDivElement | null = null;
    if (finoPuntero && !liviano) {
      cursor = document.createElement("div");
      cursor.className = "mx-cursor"; cursor.setAttribute("aria-hidden", "true");
      document.body.appendChild(cursor);
      const sobre = (e: Event) => {
        const el = (e.target as HTMLElement | null)?.closest("a,button,summary,[data-iman],.mx-giro");
        cursor?.classList.toggle("grande", Boolean(el));
      };
      document.addEventListener("pointerover", sobre);
      limpiar.push(() => { document.removeEventListener("pointerover", sobre); cursor?.remove(); });
    }

    // ---------- Cinta: la velocidad sigue al scroll ----------
    let cintaX = 0, ultimoScroll = window.scrollY, velScroll = 0, sentido = 1;
    if (track) track.classList.add("mx-js");

    // ---------- Bucle principal ----------
    let raf = 0, ultimoT = performance.now(), acumulado = 0;
    const intervaloAurora = liviano ? 1000 / 20 : 1000 / 40;
    const bucle = (t: number) => {
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(48, t - ultimoT); ultimoT = t;
      puntero.sx = lerp(puntero.sx, puntero.x, 0.08); puntero.sy = lerp(puntero.sy, puntero.y, 0.08);

      // Velocidad del scroll
      const y = window.scrollY, dy = y - ultimoScroll; ultimoScroll = y;
      velScroll = lerp(velScroll, dy, 0.15);
      if (Math.abs(dy) > 0.5) sentido = dy > 0 ? 1 : -1;

      // Aurora (con menos cuadros por segundo para no gastar batería)
      acumulado += dt;
      if (heroVisible && acumulado >= intervaloAurora) { acumulado = 0; pintarAurora(t / 1000); }

      // Portada: profundidad al bajar
      if (hero && heroVisible) {
        const b = hero.getBoundingClientRect();
        const sp = limitar(-b.top / Math.max(1, b.height));
        hero.style.setProperty("--sp", sp.toFixed(4));
        const px = (puntero.sx / window.innerWidth - 0.5), py = (puntero.sy / window.innerHeight - 0.5);
        hero.style.setProperty("--px", px.toFixed(3)); hero.style.setProperty("--py", py.toFixed(3));
        hero.style.setProperty("--luzx", `${puntero.sx - b.left}px`); hero.style.setProperty("--luzy", `${puntero.sy - b.top}px`);
      }

      // Corazón: inercia
      if (giro && heroVisible) {
        if (!estadoGiro.arrastrando) {
          estadoGiro.ang += estadoGiro.vel;
          estadoGiro.vel = lerp(estadoGiro.vel, liviano ? 0 : 0.6, 0.02);
        }
        estadoGiro.inclina = lerp(estadoGiro.inclina, limitar(estadoGiro.vel / 20, -1, 1) * 14, 0.1);
        giro.style.setProperty("--giro", `${estadoGiro.ang.toFixed(1)}deg`);
        giro.style.setProperty("--inclina", `${estadoGiro.inclina.toFixed(2)}deg`);
      }

      // Pasos: la línea se dibuja mientras se baja
      if (pasos) {
        const b = pasos.getBoundingClientRect();
        const p = limitar((window.innerHeight * 0.85 - b.top) / (b.height + window.innerHeight * 0.3));
        pasos.style.setProperty("--pasos", p.toFixed(3));
        pasos.querySelectorAll<HTMLElement>(".lx-step").forEach((s, i, todos) => s.classList.toggle("mx-alcanzado", p >= (i + 0.5) / todos.length));
      }

      // Cinta
      if (track) {
        const base = 0.6 + Math.min(14, Math.abs(velScroll) * 0.35);
        cintaX -= base * sentido * (dt / 16);
        const mitad = track.scrollWidth / 2;
        if (mitad > 0) { if (cintaX <= -mitad) cintaX += mitad; if (cintaX > 0) cintaX -= mitad; }
        const sesgo = limitar(velScroll * 0.25, -8, 8);
        track.style.transform = `translate3d(${cintaX.toFixed(1)}px,0,0) skewX(${(-sesgo).toFixed(2)}deg)`;
      }

      // Cierre: el corazón aterriza
      if (cta) {
        const b = cta.getBoundingClientRect();
        const p = limitar((window.innerHeight - b.top) / (window.innerHeight * 0.7));
        cta.style.setProperty("--llegada", p.toFixed(3));
      }

      // Imanes
      imanes.forEach((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = puntero.x - cx, dy2 = puntero.y - cy, dist = Math.hypot(dx, dy2), radio = Math.max(r.width, r.height) * 0.9;
        const f = dist < radio ? (1 - dist / radio) : 0;
        const tx = lerp(parseFloat(el.dataset.tx || "0"), dx * f * 0.35, 0.18), ty = lerp(parseFloat(el.dataset.ty || "0"), dy2 * f * 0.35, 0.18);
        el.dataset.tx = String(tx); el.dataset.ty = String(ty);
        el.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
      });

      if (cursor) cursor.style.transform = `translate3d(${puntero.sx}px,${puntero.sy}px,0)`;
    };
    raf = requestAnimationFrame(bucle);

    const visibilidad = () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { ultimoT = performance.now(); raf = requestAnimationFrame(bucle); }
    };
    document.addEventListener("visibilitychange", visibilidad);
    limpiar.push(() => { document.removeEventListener("visibilitychange", visibilidad); cancelAnimationFrame(raf); });

    return () => {
      limpiar.forEach((f) => f());
      if (track) { track.classList.remove("mx-js"); track.style.transform = ""; }
      raiz.classList.remove("mx-on", "mx-liviano");
    };
  }, []);

  return null;
}
