"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";

type Funcion = { id: string; titulo: string; corto: string; texto: string; puntos: string[]; icono: IconName; color: string; demo: { etiqueta: string; titulo: string; filas: [string, string][] } };

const funciones: Funcion[] = [
  { id: "citas", titulo: "Citas médicas", corto: "Nunca más una cita olvidada", icono: "cita", color: "lima",
    texto: "Crea, edita y confirma citas. Adjunta documentos y registra resultados e indicaciones para tenerlos a mano en la próxima consulta.",
    puntos: ["Fecha, hora, médico y lugar", "Resultados e indicaciones de cada cita", "Estado: programada, confirmada o realizada"],
    demo: { etiqueta: "PRÓXIMA CITA", titulo: "Control de medicina general", filas: [["Mañana", "9:00 a. m."], ["Profesional", "Dra. Pérez"], ["Estado", "Confirmada"]] } },
  { id: "medicamentos", titulo: "Medicamentos", corto: "Cada dosis, a su hora", icono: "dosis", color: "coral",
    texto: "Organiza horarios y dosis, marca cada toma u omisión y revisa existencias e historial. Mira de un vistazo qué llevas del día.",
    puntos: ["Dosis, unidad y horarios", "Marca cada toma u omisión", "Aviso cuando quedan pocas existencias"],
    demo: { etiqueta: "HOY", titulo: "Tus dosis del día", filas: [["08:00", "Tomada"], ["14:00", "Tomada"], ["20:00", "Pendiente"]] } },
  { id: "mediciones", titulo: "Mi salud", corto: "Tus números, con contexto", icono: "medicion", color: "turquesa",
    texto: "Registra presión arterial, glucosa, peso, saturación, temperatura y pulso. Consulta su evolución en gráficas fáciles de leer.",
    puntos: ["6 tipos de medición", "Gráficas de evolución", "Fecha y hora de cada registro"],
    demo: { etiqueta: "PRESIÓN ARTERIAL", titulo: "Última semana", filas: [["Lunes", "118/78"], ["Miércoles", "121/80"], ["Viernes", "117/76"]] } },
  { id: "calendario", titulo: "Calendario", corto: "Todo tu mes en una vista", icono: "inicio", color: "sol",
    texto: "Consulta el mes, la semana o el día. Identifica cada tipo de evento por su color y anticipa lo que viene sin buscar entre papeles y chats.",
    puntos: ["Vista por mes, semana y día", "Colores por tipo de evento", "Lo próximo siempre arriba"],
    demo: { etiqueta: "DICIEMBRE", titulo: "Esta semana", filas: [["Lun 15", "Laboratorio"], ["Mié 17", "Cita cardiología"], ["Vie 19", "Control de peso"]] } },
  { id: "historial", titulo: "Historial médico", corto: "Tus antecedentes, ordenados", icono: "documento", color: "lima",
    texto: "Reúne alergias, condiciones, cirugías, consultas y tratamientos. Exporta el historial con contraseña y llega a cada consulta con la información lista.",
    puntos: ["Alergias y condiciones", "Cirugías, consultas y tratamientos", "Exportación protegida con contraseña"],
    demo: { etiqueta: "MI HISTORIAL", titulo: "Antecedentes", filas: [["Alergias", "Registradas"], ["Cirugías", "1 registro"], ["Resultados", "3 documentos"]] } },
  { id: "familia", titulo: "Perfiles familiares", corto: "Cuida a los tuyos desde tu cuenta", icono: "perfil", color: "coral",
    texto: "Organiza la información de salud de tu familia en perfiles separados. Cada perfil tiene sus propias citas, medicamentos y mediciones, y cambias entre ellos con un toque.",
    puntos: ["Perfiles separados por persona", "Cambia de perfil en un toque", "Ideal para cuidadores"],
    demo: { etiqueta: "VIENDO A", titulo: "Mamá", filas: [["Citas", "2 este mes"], ["Medicamentos", "3 activos"], ["Última presión", "Ayer"]] } },
];

const pasos = [
  { n: "1", t: "Crea tu cuenta", d: "Nombre, correo y contraseña. Toma menos de un minuto." },
  { n: "2", t: "Crea los perfiles", d: "Tu perfil y, si cuidas a alguien, el de tus familiares." },
  { n: "3", t: "Registra lo importante", d: "Empieza con una cita, un medicamento o una medición." },
  { n: "4", t: "Consulta cuando quieras", d: "Desde el celular o la computadora, a cualquier hora." },
];

const preguntas = [
  { p: "¿Cómo empiezo?", r: "Toca Crear mi cuenta, escribe tu nombre, correo y contraseña, y entras de una vez. Después ya puedes registrar tu primera cita, medicamento o medición." },
  { p: "¿Quién puede ver mi información?", r: "Solo tú, después de iniciar sesión. Cada cuenta está protegida con controles de acceso y tus documentos se guardan en almacenamiento privado. Esta página pública no muestra ningún dato tuyo." },
  { p: "¿Puedo llevar la salud de mis papás o mis hijos?", r: "Sí. Desde tu perfil puedes crear perfiles familiares, cada uno con sus propios registros, siempre que tengas autorización de esa persona." },
  { p: "¿La app me dice qué hacer con mi tratamiento?", r: "No. Mi Salud te ayuda a organizar y consultar tu información, pero no diagnostica ni recomienda cambios. Para cualquier decisión, habla con tu profesional de salud." },
  { p: "¿Necesito descargar algo?", r: "No. Funciona desde el navegador. Si quieres, puedes agregarla a la pantalla de inicio de tu celular para abrirla como una app." },
  { p: "¿Puedo borrar mi cuenta?", r: "Sí. Desde Perfil → Privacidad puedes exportar tu historial o eliminar tu cuenta cuando quieras." },
];

const secciones = [
  { id: "que-es", t: "Qué es" },
  { id: "funciones", t: "Funciones" },
  { id: "privacidad", t: "Privacidad" },
  { id: "instalar", t: "Guía de acceso" },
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

      <header className={`lx-header${scrolled ? " is-scrolled" : ""}${menu ? " menu-abierto" : ""}`}>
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
            <Link className="btn btn-principal lx-btn-sm" href="/app">Abrir la app <Icon name="externo" size={18} /></Link>
          </div>
          <button className={`lx-burger${menu ? " open" : ""}`} aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu} aria-controls="lx-menu" onClick={() => setMenu(!menu)}>
            <span /><span /><span />
          </button>
        </div>
      </header>
        <div id="lx-menu" className={`lx-menu${menu ? " open" : ""}`} hidden={!menu}>
        {secciones.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} onClick={() => setMenu(false)} style={{ animationDelay: `${i * 0.05}s` }}>
            {s.t}<Icon name="abrir" size={18} />
          </a>
        ))}
        <div className="lx-menu-cta">
          <Link className="btn btn-principal full" href="/app" onClick={() => setMenu(false)}>Abrir la app</Link>
          <Link className="btn btn-secundario full" href="/login?modo=crear" onClick={() => setMenu(false)}>Crear mi cuenta</Link>
        </div>
      </div>


      {/* HERO */}
      <section className="lx-hero">
        <div className="lx-blob b1" aria-hidden="true" /><div className="lx-blob b2" aria-hidden="true" /><div className="lx-blob b3" aria-hidden="true" />
        <div className="lx-hero-in">
          <div className="lx-hero-copy">
            <p className="lx-pill"><span className="lx-dot" /> APP WEB DE SALUD PERSONAL</p>
            <h1>Tu salud, <span className="lx-grad">más cerca y en orden.</span></h1>
            <p className="lx-lead">Organiza tus <b>citas</b>, <b>medicamentos</b> y <b>registros de salud</b>, y los de tu familia, en un solo lugar. Sabes qué toca hoy y llegas organizado a cada consulta.</p>
            <div className="lx-actions">
              <Link className="btn btn-principal lx-btn-lg" href="/app">Abrir la app <Icon name="externo" size={18} /></Link>
              <Link className="btn lx-btn-ghost lx-btn-lg" href="/login?modo=crear">Crear mi cuenta</Link>
            </div>
            <a className="lx-guia-link" href="#instalar"><Icon name="abajo" size={16} /> Cómo agregar el acceso</a>
          </div>

          <div ref={deviceRef} className="landing-device-wrap lx-device-wrap" onPointerMove={inclinar} onPointerLeave={soltar} onPointerCancel={soltar}>
            <div className="lx-float f1" aria-hidden="true"><span className="lx-float-ico sol"><Icon name="cita" size={16} /></span><div><b>Próxima cita</b><small>Hoy · 10:30 a. m.</small></div></div>
            <div className="lx-float f2" aria-hidden="true"><span className="lx-float-ico coral"><Icon name="dosis" size={16} /></span><div><b>Medicamento</b><small>Marcado como tomado</small></div></div>
            <div className="landing-device lx-device" aria-label="Vista ilustrativa de la aplicación Mi Salud">
              <div className="device-speaker" />
              <div className="lx-dev-top"><div><h2>Mi Salud</h2><small>Tu resumen de hoy</small></div><span className="lx-dev-bell"><Icon name="aviso" size={16} /></span></div>
              <div className="lx-dev-agenda">
                <p>Hoy en tu agenda</p>
                <div className="lx-dev-item"><span className="lx-dev-ico lima"><Icon name="cita" size={15} /></span><div><strong>Cita médica</strong><small>10:30 a. m.</small></div></div>
                <div className="lx-dev-item"><span className="lx-dev-ico sol"><Icon name="dosis" size={15} /></span><div><strong>Medicamento</strong><small>8:00 a. m. · Tomado</small></div><span className="device-check"><Icon name="confirmar" size={14} /></span></div>
              </div>
              <div className="lx-device-ring">
                <div className="lx-mini-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><circle className="on" cx="22" cy="22" r="18" /></svg><b>67%</b></div>
                <div><strong>Mi día de salud</strong><small>2 de 3 dosis tomadas</small></div>
              </div>
              <div className="lx-dev-chart">
                <strong>Presión arterial</strong><small>Evolución · Últimos registros</small>
                <svg viewBox="0 0 200 50" aria-hidden="true"><polyline points="4,40 34,30 64,34 94,22 124,28 154,16 196,24" /><circle cx="196" cy="24" r="4" /></svg>
              </div>
              <div className="device-tabs"><span>Inicio</span><span>Agenda</span><span>Mi salud</span></div>
            </div>
            <p className="lx-vista">VISTA ILUSTRATIVA</p>
          </div>
        </div>
      </section>

      <div className="lx-marquee" aria-hidden="true">
        <div className="lx-marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="lx-marquee-set">
              <span>Citas médicas</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Medicamentos</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Presión arterial</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Glucosa</span><i aria-hidden="true"><Icon name="destello" size={14} /></i>
              <span>Peso</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Historial</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Perfiles familiares</span><i aria-hidden="true"><Icon name="destello" size={14} /></i><span>Recordatorios</span><i aria-hidden="true"><Icon name="destello" size={14} /></i>
            </div>
          ))}
        </div>
      </div>

      <section className="lx-beneficios" aria-label="Lo esencial de Mi Salud">
        <div data-reveal><span className="lima"><Icon name="inicio" size={20} /></span>Úsala desde el navegador</div>
        <div data-reveal><span className="turquesa"><Icon name="seguridad" size={20} /></span>Tus datos son privados</div>
        <div data-reveal><span className="coral"><Icon name="salud" size={20} /></span>Para ti y tu familia</div>
      </section>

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
              <li><span className="lx-x"><Icon name="cerrar" size={14} /></span>Fórmulas y órdenes perdidas</li>
              <li><span className="lx-x"><Icon name="cerrar" size={14} /></span>“¿Ya me tomé la pastilla?”</li>
              <li><span className="lx-x"><Icon name="cerrar" size={14} /></span>Mediciones en papelitos</li>
              <li><span className="lx-x"><Icon name="cerrar" size={14} /></span>Llegar a la cita sin datos</li>
            </ul>
          </div>
          <div className="lx-compare-arrow" aria-hidden="true"><Icon name="derecha" size={40} /></div>
          <div className="lx-compare-card despues">
            <p className="lx-tag">Con Mi Salud</p>
            <ul>
              <li><span className="lx-ok"><Icon name="confirmar" size={14} /></span>Todo guardado y ordenado</li>
              <li><span className="lx-ok"><Icon name="confirmar" size={14} /></span>Cada toma marcada a su hora</li>
              <li><span className="lx-ok"><Icon name="confirmar" size={14} /></span>Gráficas de tu evolución</li>
              <li><span className="lx-ok"><Icon name="confirmar" size={14} /></span>Tu historial listo para mostrar</li>
            </ul>
          </div>
        </div>

        <div className="lx-audience">
          {[
            { e: "perfil" as IconName, t: "Para ti", d: "Lleva el control de tus citas, tratamientos y mediciones sin depender de la memoria.", c: "lima" },
            { e: "manos" as IconName, t: "Para quien cuida", d: "Si acompañas a tus papás, a tu pareja o a tus hijos, maneja sus perfiles desde tu misma cuenta.", c: "coral" },
            { e: "texto" as IconName, t: "Para adultos mayores", d: "Letra grande, alto contraste y botones claros. Se ajusta desde Perfil → Accesibilidad.", c: "turquesa" },
          ].map((a, i) => (
            <article key={a.t} className={`lx-aud ${a.c}`} data-reveal style={{ transitionDelay: `${i * 0.08}s` }}>
              <span className="lx-aud-emoji" aria-hidden="true"><Icon name={a.e} size={26} /></span>
              <h3>{a.t}</h3>
              <p>{a.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FUNCIONES */}
      <section className="lx-section lx-funciones" id="funciones">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">01 / Qué puedes hacer</p>
          <h2>Todo lo importante, en un solo lugar.</h2>
          <p>Consulta lo que necesitas sin buscar entre papeles, notas y calendarios. Toca cada función para ver cómo funciona.</p>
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
        <p className="feature-footnote"><Icon name="confirmar" size={16} /> Consulta tus avisos y recordatorios dentro de Mi Salud.</p>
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
          <Link className="btn btn-principal lx-btn-lg" href="/login?modo=crear">Empezar ahora <Icon name="derecha" size={18} /></Link>
        </div>
      </section>

      {/* PRIVACIDAD */}
      <section className="lx-privacy" id="privacidad">
        <div className="lx-privacy-in">
          <div data-reveal>
            <span className="lx-priv-lock"><Icon name="seguridad" size={24} /></span>
            <p className="eyebrow">02 / Privacidad</p>
            <h2>Tus datos siguen siendo tuyos.</h2>
            <ul className="lx-checks">
              <li><Icon name="confirmar" size={18} />Solo tú puedes acceder a tus propios datos.</li>
              <li><Icon name="confirmar" size={18} />Tus documentos se guardan en almacenamiento privado.</li>
              <li><Icon name="confirmar" size={18} />Puedes exportar o eliminar tu cuenta.</li>
            </ul>
          </div>
          <div className="lx-acces" data-reveal>
            <p className="eyebrow">A tu manera</p>
            <h3>Una app más fácil de usar</h3>
            <p>Ajusta cómo ves y usas Mi Salud desde Perfil → Accesibilidad:</p>
            <div className="lx-acces-op"><span><Icon name="texto" size={16} /></span>Texto grande</div>
            <div className="lx-acces-op"><span><Icon name="contraste" size={16} /></span>Alto contraste</div>
            <div className="lx-acces-op"><span><Icon name="movimiento" size={16} /></span>Reducir movimiento</div>
          </div>
        </div>
      </section>

      {/* INSTALAR */}
      <section className="lx-section lx-install" id="instalar">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">03 / Guía de acceso directo</p>
          <h2>Mi Salud, a un toque.</h2>
          <p>Agrega Mi Salud a la pantalla de inicio de tu celular para volver sin buscarla en el navegador.</p>
        </div>
        <div className="install-platforms">
          <article className="install-platform" data-reveal>
            <div className="lx-inst-h"><span className="lima"><Icon name="compartir" size={22} /></span><div><p className="eyebrow">iPhone</p><h3>Safari</h3></div></div>
            <ol className="lx-pasos">
              <li>Abre Mi Salud en Safari.</li>
              <li>Toca <strong>Compartir</strong> y elige <strong>Agregar a pantalla de inicio</strong>.</li>
              <li>Toca <strong>Agregar</strong> para confirmar.</li>
            </ol>
          </article>
          <article className="install-platform" data-reveal>
            <div className="lx-inst-h"><span className="sol"><Icon name="puntos" size={22} /></span><div><p className="eyebrow">Android</p><h3>Chrome</h3></div></div>
            <ol className="lx-pasos">
              <li>Abre Mi Salud en Chrome.</li>
              <li>Toca el menú de tres puntos y elige <strong>Agregar a la pantalla principal</strong> o <strong>Instalar app</strong>, según la opción que aparezca.</li>
              <li>Sigue las instrucciones para confirmar.</li>
            </ol>
          </article>
        </div>
        <p className="lx-nota">El nombre de la opción puede variar según el celular y la versión del navegador.</p>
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
        <h2>Tu salud, más a mano.</h2>
        <p>Abre Mi Salud desde tu navegador. Si aún no tienes cuenta, créala en un minuto.</p>
        <div className="lx-actions lx-center">
          <Link className="btn btn-principal lx-btn-lg" href="/app">Abrir la app <Icon name="externo" size={18} /></Link>
          <Link className="btn lx-btn-ghost lx-btn-lg" href="/login?modo=crear">Crear mi cuenta</Link>
        </div>
      </section>

      <footer className="lx-footer">
        <div className="lx-footer-in">
          <div className="lx-footer-about">
            <Link href="/" className="landing-brand"><span className="marca-ico lx-logo"><Icon name="salud" /></span><span>Mi Salud</span></Link>
            <p>Mi Salud te ayuda a organizar tu información y la de tu familia. No sustituye a un profesional de la salud.</p>
            <Link className="btn btn-principal lx-btn-sm" href="/app">Abrir la app <Icon name="externo" size={18} /></Link>
          </div>
          <nav className="lx-footer-col" aria-label="Producto">
            <strong>Producto</strong>
            <a href="#que-es">Qué es</a>
            <a href="#funciones">Funciones</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#privacidad">Privacidad</a>
            <a href="#instalar">Guía de acceso</a>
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
        <div className="lx-creador">
          <span className="lx-creador-ico"><Icon name="perfil" size={20} /></span>
          <div>
            <small>Creada por</small>
            <b>Iván Gerardo Rodríguez Bustamante</b>
            <span className="lx-creador-links">
              <a href="mailto:ivan.rodriguezbu@gmail.com">ivan.rodriguezbu@gmail.com</a>
              <a href="https://wa.me/573052319414" target="_blank" rel="noopener noreferrer">WhatsApp 305 231 9414</a>
            </span>
          </div>
        </div>
        <div className="lx-footer-bottom">
          <span>© {new Date().getFullYear()} Mi Salud · Uso personal · No sustituye la atención médica.</span>
          <a href="#" className="lx-top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Volver arriba</a>
        </div>
      </footer>
    </main>
  );
}
