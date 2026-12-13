"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { CineScroll } from "@/components/CineScroll";
import { MovimientoPortada, Palabras } from "@/components/MovimientoPortada";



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
  const barraRef = useRef<HTMLDivElement>(null);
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
        if (barraRef.current) barraRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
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

  return (
    <main className="landing lx">
      <MovimientoPortada />
      <div ref={barraRef} className="lx-progress" aria-hidden="true" />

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
            <Link className="btn btn-principal lx-btn-sm" href="/login?modo=crear">Crear cuenta gratis</Link>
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
          <Link className="btn btn-principal full" href="/login?modo=crear" onClick={() => setMenu(false)}>Crear cuenta gratis</Link>
          <Link className="btn btn-secundario full" href="/login" onClick={() => setMenu(false)}>Ya tengo cuenta</Link>
        </div>
      </div>


      {/* HERO */}
      <section className="lx-hero h3d-hero">
        <canvas className="mx-aurora" width={160} height={100} aria-hidden="true" />
        <div className="mx-luz" aria-hidden="true" />
        <div className="lx-blob b1" aria-hidden="true" /><div className="lx-blob b2" aria-hidden="true" /><div className="lx-blob b3" aria-hidden="true" />
        <div className="lx-hero-in">
          <div className="lx-hero-copy">
            <p className="lx-pill"><span className="lx-dot" /> APP WEB DE SALUD PERSONAL</p>
            <h1 className="h3d-titulo" data-palabras><Palabras texto="Tu salud y la de tu familia," /><span className="lx-grad"><Palabras texto="más cerca." desde={6} /></span></h1>
            <p className="lx-lead">Organiza tus <b>citas</b>, <b>medicamentos</b> y <b>registros de salud</b>, y los de tu familia, en un solo lugar. Sabes qué toca hoy y llegas organizado a cada consulta.</p>
            <div className="lx-actions">
              <Link className="h3d-cta" data-iman href="/login?modo=crear"><span>Empieza gratis hoy</span><i><Icon name="derecha" size={22} /></i></Link>
              <Link className="btn lx-btn-ghost lx-btn-lg" data-iman href="/login">Ya tengo cuenta</Link>
            </div>
            <a className="lx-guia-link" href="#instalar"><Icon name="abajo" size={16} /> Cómo agregar el acceso</a>
          </div>

          <div ref={deviceRef} className="h3d-escena" onPointerMove={inclinar} onPointerLeave={soltar} onPointerCancel={soltar}>
            <div className="h3d-disco" aria-hidden="true" />
            <Image className="h3d h3d-calendario" src="/3d/calendario.webp" alt="" width={260} height={260} aria-hidden="true" />
            <Image className="h3d h3d-celular" src="/3d/celular.webp" alt="" width={220} height={260} aria-hidden="true" />
            <Image className="h3d h3d-cuidador" src="/3d/cuidador.webp" alt="Joven cuidador sonriente con su tableta" width={420} height={560} priority />
            <Image className="h3d h3d-abuela" src="/3d/abuela.webp" alt="Abuelita sonriente saludando con su celular" width={420} height={560} priority />
            <div className="mx-giro" role="button" tabIndex={0} aria-label="Corazón de Mi Salud. Arrástralo o usa las flechas para girarlo">
              <Image className="h3d h3d-corazon" src="/3d/corazon.webp" alt="" width={240} height={240} aria-hidden="true" />
              <span className="mx-giro-pista" aria-hidden="true"><Icon name="atras" size={14} />Gíralo<Icon name="derecha" size={14} /></span>
            </div>
            <div className="lx-float h3d-chip c1" aria-hidden="true"><span className="lx-float-ico sol"><Icon name="cita" size={16} /></span><div><b>Cita de la abuela</b><small>Jueves · 9:00 a. m.</small></div></div>
            <div className="lx-float h3d-chip c2" aria-hidden="true"><span className="lx-float-ico coral"><Icon name="confirmar" size={16} /></span><div><b>Pastilla tomada</b><small>8:00 a. m.</small></div></div>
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
          <h2 data-palabras><Palabras texto="Tu cuaderno de salud," /><span className="lx-under"><Palabras texto="pero inteligente." desde={4} /></span></h2>
          <p>Fórmulas en el cajón, citas en el chat, resultados en el correo y la presión anotada en un papel. Mi Salud nace para juntar todo eso en un solo lugar, fácil de consultar y siempre contigo.</p>
        </div>

        <div className="lx-compare" data-reveal data-mx-ver>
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
            <article key={a.t} className={`lx-aud ${a.c}`} data-reveal data-relieve style={{ transitionDelay: `${i * 0.08}s` }}>
              <span className="lx-aud-emoji" aria-hidden="true"><Icon name={a.e} size={26} /></span>
              <h3>{a.t}</h3>
              <p>{a.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FUNCIONES */}
      <CineScroll />

      {/* CÓMO FUNCIONA */}
      <section className="lx-section" id="como-funciona">
        <div className="lx-heading" data-reveal>
          <p className="eyebrow">Cómo funciona</p>
          <h2 data-palabras><Palabras texto="Empieza en 4 pasos." /></h2>
          <p>No necesitas instalar nada ni saber de tecnología.</p>
        </div>
        <ol className="lx-steps">
          {pasos.map((p, i) => (
            <li key={p.n} className="lx-step" data-reveal data-relieve style={{ transitionDelay: `${i * 0.1}s` }}>
              <span className="lx-step-n">{p.n}</span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* PRIVACIDAD */}
      <section className="lx-privacy" id="privacidad">
        <div className="lx-privacy-in">
          <div data-reveal>
            <span className="lx-priv-lock" data-mx-ver><Icon name="seguridad" size={24} /></span>
            <p className="eyebrow">02 / Privacidad</p>
            <h2 data-palabras><Palabras texto="Tus datos siguen siendo tuyos." /></h2>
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
          <h2 data-palabras><Palabras texto="Mi Salud, a un toque." /></h2>
          <p>Agrega Mi Salud a la pantalla de inicio de tu celular para volver sin buscarla en el navegador.</p>
        </div>
        <div className="install-platforms">
          <article className="install-platform" data-reveal data-relieve>
            <div className="lx-inst-h"><span className="lima"><Icon name="compartir" size={22} /></span><div><p className="eyebrow">iPhone</p><h3>Safari</h3></div></div>
            <ol className="lx-pasos">
              <li>Abre Mi Salud en Safari.</li>
              <li>Toca <strong>Compartir</strong> y elige <strong>Agregar a pantalla de inicio</strong>.</li>
              <li>Toca <strong>Agregar</strong> para confirmar.</li>
            </ol>
          </article>
          <article className="install-platform" data-reveal data-relieve>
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
          <h2 data-palabras><Palabras texto="Lo que más nos preguntan." /></h2>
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
        <Image className="h3d h3d-cta-corazon" src="/3d/corazon.webp" alt="" width={200} height={200} aria-hidden="true" />
        <Image className="h3d h3d-cta-celular" src="/3d/celular.webp" alt="" width={170} height={200} aria-hidden="true" />
        <h2 data-palabras><Palabras texto="Tu salud, más a mano." /></h2>
        <p>Crea tu cuenta gratis en un minuto y empieza con tu primera cita o medicamento.</p>
        <div className="lx-actions lx-center">
          <Link className="h3d-cta" data-iman href="/login?modo=crear"><span>Crear mi cuenta gratis</span><i><Icon name="derecha" size={22} /></i></Link>
        </div>
        <p className="lx-cta-login">¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link></p>
      </section>

      <footer className="lx-footer">
        <div className="lx-footer-in">
          <div className="lx-footer-about">
            <Link href="/" className="landing-brand"><span className="marca-ico lx-logo"><Icon name="salud" /></span><span>Mi Salud</span></Link>
            <p>Mi Salud te ayuda a organizar tu información y la de tu familia. No sustituye a un profesional de la salud.</p>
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
