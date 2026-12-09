"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";

type Funcion = { id: string; titulo: string; corto: string; texto: string; puntos: string[]; icono: IconName; color: string; demo: { etiqueta: string; titulo: string; filas: [string, string][] } };

const funciones: Funcion[] = [
  { id: "citas", titulo: "Citas médicas", corto: "Nunca más una cita olvidada", icono: "cita", color: "lima",
    texto: "Guarda cada consulta con fecha, hora, profesional, lugar y motivo. Después de ir, añade resultados, órdenes e indicaciones para tenerlas a mano en la próxima visita.",
    puntos: ["Fecha, hora, médico y lugar", "Resultados e indicaciones de cada cita", "Estado: programada, confirmada o realizada"],
    demo: { etiqueta: "PRÓXIMA CITA", titulo: "Control de medicina general", filas: [["Mañana", "9:00 a. m."], ["Profesional", "Dra. Pérez"], ["Estado", "Confirmada ✓"]] } },
  { id: "medicamentos", titulo: "Medicamentos", corto: "Cada dosis, a su hora", icono: "dosis", color: "coral",
    texto: "Anota tus tratamientos con dosis y horarios. Marca cada toma y mira de un vistazo qué llevas del día. Puedes activar recordatorios en tu celular.",
    puntos: ["Dosis, unidad y horarios", "Marca tomada u omitida", "Recordatorios en el celular"],
    demo: { etiqueta: "HOY", titulo: "Tus dosis del día", filas: [["08:00", "Tomada ✓"], ["14:00", "Tomada ✓"], ["20:00", "Pendiente"]] } },
  { id: "mediciones", titulo: "Mediciones", corto: "Tus números, con contexto", icono: "medicion", color: "turquesa",
    texto: "Registra presión arterial, glucosa, peso, saturación, temperatura y pulso. La app te muestra cómo cambian con el tiempo en gráficas fáciles de leer.",
    puntos: ["6 tipos de medición", "Gráficas de evolución", "Fecha y hora de cada registro"],
    demo: { etiqueta: "PRESIÓN ARTERIAL", titulo: "Última semana", filas: [["Lunes", "118/78"], ["Miércoles", "121/80"], ["Viernes", "117/76"]] } },
  { id: "calendario", titulo: "Calendario", corto: "Todo tu mes en una vista", icono: "inicio", color: "sol",
    texto: "Mira tus citas, tomas y controles por día o por mes. Así anticipas lo que viene sin buscar entre papeles, notas y chats.",
    puntos: ["Vista por día y por mes", "Colores por tipo de evento", "Lo próximo siempre arriba"],
    demo: { etiqueta: "DICIEMBRE", titulo: "Esta semana", filas: [["Lun 15", "Laboratorio"], ["Mié 17", "Cita cardiología"], ["Vie 19", "Control de peso"]] } },
  { id: "historial", titulo: "Historial", corto: "Tus antecedentes, ordenados", icono: "documento", color: "lima",
    texto: "Reúne alergias, condiciones, cirugías, tratamientos y resultados en un solo lugar. Llega a cada consulta con la información lista para mostrar.",
    puntos: ["Alergias y condiciones", "Cirugías y tratamientos", "Documentos en almacenamiento privado"],
    demo: { etiqueta: "MI HISTORIAL", titulo: "Antecedentes", filas: [["Alergias", "Registradas"], ["Cirugías", "1 registro"], ["Resultados", "3 documentos"]] } },
  { id: "familia", titulo: "Familia", corto: "Cuida a los tuyos desde tu cuenta", icono: "perfil", color: "coral",
    texto: "Crea perfiles para tus papás, hijos o la persona que acompañas. Cada perfil tiene sus propias citas, medicamentos y mediciones, y cambias entre ellos con un toque.",
    puntos: ["Perfiles separados por persona", "Cambia de perfil en un toque", "Ideal para cuidadores"],
    demo: { etiqueta: "VIENDO A", titulo: "Mamá", filas: [["Citas", "2 este mes"], ["Medicamentos", "3 activos"], ["Última presión", "Ayer"]] } },
];

const pasos = [
  { n: "1", t: "Crea tu cuenta", d: "Nombre, correo y contraseña. Toma menos de un minuto." },
  { n: "2", t: "Confirma tu correo", d: "Abre el mensaje que te llega y activa tu cuenta." },
  { n: "3", t: "Registra lo importante", d: "Empieza con una cita, un medicamento o una medición." },
  { n: "4", t: "Consulta cuando quieras", d: "Desde el celular o la computadora, a cualquier hora." },
];

const preguntas = [
  { p: "¿Cómo empiezo?", r: "Toca Crear mi cuenta, escribe tu nombre, correo y contraseña, y confirma el mensaje que te llega al correo. Después ya puedes registrar tu primera cita, medicamento o medición." },
  { p: "¿Quién puede ver mi información?", r: "Solo tú, después de iniciar sesión. Cada cuenta está protegida con controles de acceso y tus documentos se guardan en almacenamiento privado. Esta página pública no muestra ningún dato tuyo." },
  { p: "¿Puedo llevar la salud de mis papás o mis hijos?", r: "Sí. Desde tu perfil puedes crear perfiles familiares, cada uno con sus propios registros, siempre que tengas autorización de esa persona." },
  { p: "¿La app me dice qué hacer con mi tratamiento?", r: "No. Mi Salud te ayuda a organizar y consultar tu información, pero no diagnostica ni recomienda cambios. Para cualquier decisión, habla con tu profesional de salud." },
  { p: "¿Necesito descargar algo?", r: "No. Funciona desde el navegador. Si quieres, puedes agregarla a la pantalla de inicio de tu celular para abrirla como una app." },
  { p: "¿Puedo borrar mi cuenta?", r: "Sí. Desde Perfil → Privacidad puedes exportar tu historial o eliminar tu cuenta cuando quieras." },
];

const secciones = [
  { id: "que-es", t: "Qué es" },
  { id: "funciones", t: "Funciones" },
  { id: "como-funciona", t: "Cómo funciona" },
  { id: "preguntas", t: "Preguntas" },
];

export default function LandingPage() {
  const [menu, setMenu] = useState(false);
  const [activa, setActiva] = useState("");
  const [funcion, setFuncion] = useState(0);
  const [progreso, setProgreso] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const deviceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = () => document.documentElement.dataset.movimiento === "reducido"
      || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveals = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      document.documentElement.classList.add("motion-ready");
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer?.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
      reveals.forEach((el) => (reduceMotion() ? el.classList.add("is-visible") : observer?.observe(el)));
    }

    const spy = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActiva(e.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" }) : null;
    secciones.forEach((s) => { const el = document.getElementById(s.id); if (el) spy?.observe(el); });

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgreso(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
        setScrolled(window.scrollY > 12);
        const device = deviceRef.current;
        if (device && !reduceMotion()) {
          const b = device.getBoundingClientRect();
          const d = (window.innerHeight / 2 - (b.top + b.height / 2)) / window.innerHeight;
          device.style.setProperty("--parallax-y", `${Math.max(-18, Math.min(18, d * 24))}px`);
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      observer?.disconnect(); spy?.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      document.documentElement.classList.remove("motion-ready");
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); };
  }, [menu]);

  function inclinar(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || document.documentElement.dataset.movimiento === "reducido") return;
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--tilt-x", `${((event.clientX - r.left) / r.width - 0.5) * 6}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${((event.clientY - r.top) / r.height - 0.5) * -6}deg`);
  }
  function soltar(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  const f = funciones[funcion];

  return (
    <main className="landing lx">
      <div className="lx-progress" style={{ width: `${progreso}%` }} aria-hidden="true" />

      <header className={`lx-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="lx-header-in">
          <Link href="/" className="landing-brand" aria-label="Mi Salud, inicio" onClick={() => setMenu(false)}>
            <span className="marca-ico lx-logo"><Icon name="salud" /></span>
            <span>Mi Salud</span>
          </Link>
          <nav className="lx-nav" aria-label="Navegación principal">
            {secciones.map((s) => (
              <a key={s.id} href={`#${s.id}`} className={activa === s.id ? "act" : ""}>{s.t}</a>
            ))}
          </nav>
          <div className="lx-header-cta">
            <Link className="lx-link-login" href="/login">Iniciar sesión</Link>
            <Link className="btn btn-principal lx-btn-sm" href="/login?modo=crear">Crear cuenta</Link>
          </div>
          <button className={`lx-burger${menu ? " open" : ""}`} aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu} aria-controls="lx-menu" onClick={() => setMenu(!menu)}>
            <span /><span /><span />
          </button>
        </div>
        <div id="lx-menu" className={`lx-menu${menu ? " open" : ""}`} hidden={!menu}>
          {secciones.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} onClick={() => setMenu(false)} style={{ animationDelay: `${i * 0.05}s` }}>
              {s.t}<Icon name="abrir" size={18} />
            </a>
          ))}
          <div className="lx-menu-cta">
            <Link className="btn btn-principal full" href="/login?modo=crear" onClick={() => setMenu(false)}>Crear mi cuenta</Link>
            <Link className="btn btn-secundario full" href="/login" onClick={() => setMenu(false)}>Ya tengo cuenta</Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="lx-hero">
        <div className="lx-blob b1" aria-hidden="true" /><div className="lx-blob b2" aria-hidden="true" /><div className="lx-blob b3" aria-hidden="true" />
        <div className="lx-hero-in">
          <div className="lx-hero-copy">
            <p className="lx-pill"><span className="lx-dot" /> Tu salud y la de tu familia, en un solo lugar</p>
            <h1>Cuida tu salud <span className="lx-grad">con energía</span> y sin enredos.</h1>
            <p className="lx-lead">Mi Salud reúne tus <b>citas</b>, <b>medicamentos</b>, <b>mediciones</b> e <b>historial</b> en una app sencilla. Sabes qué toca hoy, llegas organizado a cada consulta y acompañas a los tuyos sin perder nada.</p>
            <div className="lx-actions">
              <Link className="btn btn-principal lx-btn-lg" href="/login?modo=crear">Crear mi cuenta <span aria-hidden="true">→</span></Link>
              <a className="btn lx-btn-ghost lx-btn-lg" href="#que-es">Conocer más</a>
            </div>
            <ul className="lx-trust">
              <li><Icon name="seguridad" size={16} />Datos privados</li>
              <li><Icon name="confirmar" size={16} />Sin descargas</li>
              <li><Icon name="perfil" size={16} />Para toda la familia</li>
            </ul>
          </div>

          <div ref={deviceRef} className="landing-device-wrap lx-device-wrap" onPointerMove={inclinar} onPointerLeave={soltar} onPointerCancel={soltar}>
            <div className="lx-float f1" aria-hidden="true"><span className="lx-float-ico coral"><Icon name="dosis" size={16} /></span><div><b>Dosis de las 8:00</b><small>Tomada ✓</small></div></div>
            <div className="lx-float f2" aria-hidden="true"><span className="lx-float-ico turquesa"><Icon name="medicion" size={16} /></span><div><b>Presión 120/80</b><small>Registrada hoy</small></div></div>
            <div className="lx-float f3" aria-hidden="true"><span className="lx-float-ico sol"><Icon name="cita" size={16} /></span><div><b>Cita mañana</b><small>9:00 a. m.</small></div></div>
            <div className="landing-device lx-device" aria-label="Vista ilustrativa de la aplicación Mi Salud">
              <div className="device-speaker" />
              <div className="device-brand"><span className="marca-ico"><Icon name="salud" /></span><strong>Mi Salud</strong><span>•••</span></div>
              <p className="device-eyebrow">MARTES · HOY</p>
              <h2>Hola, Ana 👋</h2>
              <div className="lx-device-ring">
                <div className="lx-mini-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><circle className="on" cx="22" cy="22" r="18" /></svg><b>67%</b></div>
                <div><strong>Mi día de salud</strong><small>2 de 3 dosis tomadas</small></div>
              </div>
              <div className="device-dose"><span className="device-dose-time">08:00</span><div><strong>Losartán 50 mg</strong><small>Tomada</small></div><span className="device-check">✓</span></div>
              <div className="device-dose"><span className="device-dose-icon">📅</span><div><strong>Control general</strong><small>Mañana · 9:00 a. m.</small></div><span className="device-arrow">›</span></div>
              <div className="device-tabs"><span>Inicio</span><span>Citas</span><span>Medicamentos</span><span>Perfil</span></div>
            </div>
            <p className="device-caption">Vista ilustrativa con datos de ejemplo.</p>
          </div>
        </div>
      </section>

      <div className="lx-marquee" aria-hidden="true">
        <div className="lx-marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="lx-marquee-set">
              <span>Citas médicas</span><i>✦</i><span>Medicamentos</span><i>✦</i><span>Presión arterial</span><i>✦</i><span>Glucosa</span><i>✦</i>
              <span>Peso</span><i>✦</i><span>Historial</span><i>✦</i><span>Perfiles familiares</span><i>✦</i><span>Recordatorios</span><i>✦</i>
            </div>
          ))}
        </div>
      </div>

      {/* QUÉ ES */}
      <section className="lx-section" id="que-es">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">¿Qué es Mi Salud?</p>
          <h2>Tu cuaderno de salud, <span className="lx-under">pero inteligente</span>.</h2>
          <p>Fórmulas en el cajón, citas en el chat, resultados en el correo y la presión anotada en un papel. Mi Salud nace para juntar todo eso en un solo lugar, fácil de consultar y siempre contigo.</p>
        </div>

        <div className="lx-compare" data-reveal>
          <div className="lx-compare-card antes">
            <p className="lx-tag">Antes</p>
            <ul>
              <li>😵 Fórmulas y órdenes perdidas</li>
              <li>⏰ “¿Ya me tomé la pastilla?”</li>
              <li>📝 Mediciones en papelitos</li>
              <li>🤷 Llegar a la cita sin datos</li>
            </ul>
          </div>
          <div className="lx-compare-arrow" aria-hidden="true">→</div>
          <div className="lx-compare-card despues">
            <p className="lx-tag">Con Mi Salud</p>
            <ul>
              <li>✅ Todo guardado y ordenado</li>
              <li>✅ Cada toma marcada a su hora</li>
              <li>✅ Gráficas de tu evolución</li>
              <li>✅ Tu historial listo para mostrar</li>
            </ul>
          </div>
        </div>

        <div className="lx-audience">
          {[
            { e: "🙋", t: "Para ti", d: "Lleva el control de tus citas, tratamientos y mediciones sin depender de la memoria.", c: "lima" },
            { e: "🤝", t: "Para quien cuida", d: "Si acompañas a tus papás, a tu pareja o a tus hijos, maneja sus perfiles desde tu misma cuenta.", c: "coral" },
            { e: "👵", t: "Para adultos mayores", d: "Letra grande, alto contraste y botones claros. Se ajusta desde Perfil → Accesibilidad.", c: "turquesa" },
          ].map((a, i) => (
            <article key={a.t} className={`lx-aud ${a.c}`} data-reveal style={{ transitionDelay: `${i * 0.08}s` }}>
              <span className="lx-aud-emoji" aria-hidden="true">{a.e}</span>
              <h3>{a.t}</h3>
              <p>{a.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FUNCIONES */}
      <section className="lx-section lx-funciones" id="funciones">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">Funciones</p>
          <h2>Todo lo que necesitas, nada que te enrede.</h2>
          <p>Toca cada función para ver qué puedes hacer con ella.</p>
        </div>
        <div className="lx-explorer" data-reveal>
          <div className="lx-tabs" role="tablist" aria-label="Funciones de Mi Salud">
            {funciones.map((fn, i) => (
              <button key={fn.id} role="tab" id={`tab-${fn.id}`} aria-selected={funcion === i} aria-controls="lx-panel"
                className={`lx-tab ${fn.color}${funcion === i ? " on" : ""}`} onClick={() => setFuncion(i)}>
                <span className="lx-tab-ico"><Icon name={fn.icono} size={20} /></span>
                <span className="lx-tab-txt"><b>{fn.titulo}</b><small>{fn.corto}</small></span>
              </button>
            ))}
          </div>
          <div className={`lx-panel ${f.color}`} id="lx-panel" role="tabpanel" aria-labelledby={`tab-${f.id}`} key={f.id}>
            <div className="lx-panel-copy">
              <span className="lx-panel-ico"><Icon name={f.icono} size={26} /></span>
              <h3>{f.titulo}</h3>
              <p>{f.texto}</p>
              <ul>{f.puntos.map((p) => <li key={p}><Icon name="confirmar" size={16} />{p}</li>)}</ul>
            </div>
            <div className="lx-panel-demo" aria-hidden="true">
              <p className="device-eyebrow">{f.demo.etiqueta}</p>
              <strong>{f.demo.titulo}</strong>
              {f.demo.filas.map(([a, b]) => <div key={a} className="lx-demo-row"><span>{a}</span><b>{b}</b></div>)}
            </div>
          </div>
        </div>
        <p className="feature-footnote">Los recordatorios dependen de la configuración de tu cuenta y de tu dispositivo.</p>
      </section>

      {/* CÓMO FUNCIONA */}
      <section className="lx-section" id="como-funciona">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">Cómo funciona</p>
          <h2>Empieza en 4 pasos.</h2>
          <p>No necesitas instalar nada ni saber de tecnología.</p>
        </div>
        <ol className="lx-steps">
          {pasos.map((p, i) => (
            <li key={p.n} className="lx-step" data-reveal style={{ transitionDelay: `${i * 0.1}s` }}>
              <span className="lx-step-n">{p.n}</span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </li>
          ))}
        </ol>
        <div className="lx-center" data-reveal>
          <Link className="btn btn-principal lx-btn-lg" href="/login?modo=crear">Empezar ahora <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      {/* PRIVACIDAD */}
      <section className="lx-privacy" id="privacidad">
        <div className="lx-privacy-in">
          <div data-reveal>
            <p className="eyebrow">Privacidad desde el inicio</p>
            <h2>Tu información es tuya. Punto.</h2>
            <p>Tu espacio está detrás de tu cuenta. Nadie más ve tus datos y esta página pública no muestra nada personal.</p>
          </div>
          <div className="lx-privacy-grid">
            {[
              { i: "seguridad" as IconName, t: "Acceso protegido", d: "Cada cuenta solo ve su propia información." },
              { i: "documento" as IconName, t: "Archivos privados", d: "Tus documentos se guardan en almacenamiento privado." },
              { i: "perfil" as IconName, t: "Tú decides", d: "Exporta tu historial o elimina tu cuenta cuando quieras." },
            ].map((p, k) => (
              <article key={p.t} className="lx-priv-card" data-reveal style={{ transitionDelay: `${k * 0.08}s` }}>
                <span><Icon name={p.i} size={22} /></span>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* INSTALAR */}
      <section className="lx-section lx-install" id="instalar">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">Opcional</p>
          <h2>Tenla como app en tu celular.</h2>
          <p>Después de iniciar sesión, agrega Mi Salud a tu pantalla de inicio y ábrela con un toque.</p>
        </div>
        <div className="install-platforms">
          <article className="install-platform" data-reveal>
            <p className="eyebrow">iPhone / iPad</p>
            <h3>Safari</h3>
            <ol>
              <li>Inicia sesión en Mi Salud desde Safari.</li>
              <li>Toca <strong>Compartir</strong> y elige <strong>Añadir a pantalla de inicio</strong>.</li>
              <li>Toca <strong>Añadir</strong> y listo.</li>
            </ol>
          </article>
          <article className="install-platform" data-reveal>
            <p className="eyebrow">Android / computadora</p>
            <h3>Chrome o Edge</h3>
            <ol>
              <li>Inicia sesión en Mi Salud desde Chrome o Edge.</li>
              <li>Abre el menú (⋮) y elige <strong>Instalar aplicación</strong>.</li>
              <li>Confirma y ábrela desde su icono.</li>
            </ol>
          </article>
        </div>
      </section>

      {/* PREGUNTAS */}
      <section className="lx-section" id="preguntas">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">Preguntas frecuentes</p>
          <h2>Lo que más nos preguntan.</h2>
        </div>
        <div className="lx-faq">
          {preguntas.map((q) => (
            <details key={q.p} className="lx-faq-item" data-reveal>
              <summary>{q.p}<span aria-hidden="true">+</span></summary>
              <p>{q.r}</p>
            </details>
          ))}
        </div>
        <p className="lx-aviso-salud" data-reveal><b>Importante:</b> Mi Salud es una herramienta para organizar tu información. No diagnostica, no recomienda tratamientos y no reemplaza la atención de tu médico. En una emergencia, llama a la línea de emergencias de tu ciudad.</p>
      </section>

      {/* CTA */}
      <section className="lx-cta" data-reveal>
        <div className="lx-blob b4" aria-hidden="true" />
        <h2>Tu salud, organizada desde hoy.</h2>
        <p>Crea tu cuenta, confirma tu correo y registra tu primera cita en minutos.</p>
        <div className="lx-actions lx-center">
          <Link className="btn btn-principal lx-btn-lg" href="/login?modo=crear">Crear mi cuenta <span aria-hidden="true">→</span></Link>
          <Link className="btn lx-btn-ghost lx-btn-lg" href="/login">Iniciar sesión</Link>
        </div>
      </section>

      <footer className="lx-footer">
        <div className="lx-footer-in">
          <div className="lx-footer-about">
            <Link href="/" className="landing-brand"><span className="marca-ico lx-logo"><Icon name="salud" /></span><span>Mi Salud</span></Link>
            <p>Un espacio personal para organizar la información de salud tuya y de tu familia: citas, medicamentos, mediciones e historial.</p>
            <Link className="btn btn-principal lx-btn-sm" href="/login?modo=crear">Crear cuenta</Link>
          </div>
          <nav className="lx-footer-col" aria-label="Producto">
            <strong>Producto</strong>
            <a href="#que-es">Qué es</a>
            <a href="#funciones">Funciones</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#instalar">Instalar en el celular</a>
          </nav>
          <nav className="lx-footer-col" aria-label="Cuenta">
            <strong>Tu cuenta</strong>
            <Link href="/login?modo=crear">Crear cuenta</Link>
            <Link href="/login">Iniciar sesión</Link>
            <Link href="/recuperar">Recuperar contraseña</Link>
            <a href="#preguntas">Preguntas frecuentes</a>
          </nav>
          <nav className="lx-footer-col" aria-label="Legal">
            <strong>Legal</strong>
            <Link href="/privacidad">Política de privacidad</Link>
            <Link href="/terminos">Términos de uso</Link>
            <Link href="/datos">Tratamiento de datos</Link>
          </nav>
        </div>
        <div className="lx-footer-bottom">
          <span>© {new Date().getFullYear()} Mi Salud · Uso personal · No sustituye la atención médica.</span>
          <a href="#" className="lx-top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Volver arriba ↑</a>
        </div>
      </footer>
    </main>
  );
}
