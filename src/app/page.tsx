"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";

const funciones = [
  { numero: "01", titulo: "Citas médicas", texto: "Ten presentes tus consultas y sus detalles importantes.", detalle: "Guarda fecha, hora, profesional, motivo y documentos. Después puedes añadir resultados e indicaciones para encontrarlos cuando los necesites." },
  { numero: "02", titulo: "Calendario", texto: "Mira tus compromisos de salud con una perspectiva clara.", detalle: "Consulta citas, controles y otros eventos por día o mes. Así puedes anticipar lo que viene sin buscar entre notas y mensajes." },
  { numero: "03", titulo: "Medicamentos", texto: "Organiza tratamientos y lleva un registro de tus tomas.", detalle: "Anota dosis y horarios, y registra cada toma. La información te ayuda a consultar tu rutina; sigue siempre las indicaciones de tu profesional de salud." },
  { numero: "04", titulo: "Mediciones", texto: "Reúne tus registros para observar cómo cambian con el tiempo.", detalle: "Anota presión arterial, glucosa, peso, saturación, temperatura y pulso, junto con la fecha y hora de cada medición." },
  { numero: "05", titulo: "Historial médico", texto: "Ten a mano antecedentes relevantes para tus consultas.", detalle: "Organiza alergias, condiciones, cirugías, tratamientos y resultados en un solo espacio personal." },
  { numero: "06", titulo: "Perfiles familiares", texto: "Organiza información de las personas a quienes acompañas.", detalle: "Crea perfiles separados para guardar datos y registros de cada familiar desde tu cuenta, con autorización para hacerlo." },
];

export default function LandingPage() {
  const deviceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const device = deviceRef.current;
    if (!device || !("IntersectionObserver" in window)) return;
    const reduceMotion = () => document.documentElement.dataset.movimiento === "reducido"
      || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveals = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    document.documentElement.classList.add("motion-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    reveals.forEach((element) => {
      if (reduceMotion()) element.classList.add("is-visible");
      else observer.observe(element);
    });

    let frame = 0;
    const parallax = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (reduceMotion()) {
          device.style.setProperty("--parallax-y", "0px");
          return;
        }
        const bounds = device.getBoundingClientRect();
        const distance = (window.innerHeight / 2 - (bounds.top + bounds.height / 2)) / window.innerHeight;
        device.style.setProperty("--parallax-y", `${Math.max(-18, Math.min(18, distance * 24))}px`);
      });
    };
    window.addEventListener("scroll", parallax, { passive: true });
    parallax();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", parallax);
      if (frame) window.cancelAnimationFrame(frame);
      document.documentElement.classList.remove("motion-ready");
    };
  }, []);

  function inclinarDispositivo(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || document.documentElement.dataset.movimiento === "reducido") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-x", `${x * 5}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${y * -5}deg`);
  }

  function endTilt(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <main className="landing">
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="Mi Salud, inicio">
          <span className="marca-ico"><Icon name="salud" /></span>
          <span>Mi Salud</span>
        </Link>
        <nav className="landing-nav" aria-label="Navegación principal">
          <a href="#funciones">Funciones</a>
          <a href="#empezar">Cómo empezar</a>
          <a href="#nosotros">Nuestro propósito</a>
          <Link className="btn btn-secundario landing-login" href="/login">Iniciar sesión</Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">Un espacio personal para tu bienestar cotidiano</p>
          <h1>Más claridad para cuidar de ti y de tu familia.</h1>
          <p className="landing-lead">Mi Salud reúne citas, medicamentos, mediciones y antecedentes para que tu información cotidiana esté organizada y a mano, desde el celular o la computadora.</p>
          <div className="landing-actions">
            <Link className="btn btn-principal" href="/login?modo=crear">Crear mi cuenta</Link>
            <Link className="btn btn-secundario" href="/login">Ya tengo cuenta</Link>
          </div>
          <ul className="landing-benefits">
            <li>Empieza creando tu cuenta</li>
            <li>Tu espacio requiere iniciar sesión</li>
            <li>Organiza información a tu manera</li>
          </ul>
        </div>
        <div
          ref={deviceRef}
          className="landing-device-wrap"
          onPointerMove={inclinarDispositivo}
          onPointerLeave={endTilt}
          onPointerCancel={endTilt}
        >
          <div className="landing-device" aria-label="Vista ilustrativa de la aplicación Mi Salud">
            <div className="device-speaker" />
            <div className="device-brand"><span className="marca-ico"><Icon name="salud" /></span><strong>Mi Salud</strong><span>•••</span></div>
            <p className="device-eyebrow">TU RESUMEN</p>
            <h2>Tu día de salud</h2>
            <div className="device-summary"><span>Próxima cita</span><strong>Consulta médica</strong><small>Revisa horario y detalles en tu cuenta</small></div>
            <div className="device-dose"><span className="device-dose-time">08:00</span><div><strong>Medicamentos</strong><small>Tu registro de hoy</small></div><span className="device-check">✓</span></div>
            <div className="device-dose"><span className="device-dose-icon">↗</span><div><strong>Mi evolución</strong><small>Mediciones e historial</small></div><span className="device-arrow">›</span></div>
            <div className="device-tabs"><span>Inicio</span><span>Citas</span><span>Mi salud</span><span>Perfil</span></div>
          </div>
          <p className="device-caption">Vista ilustrativa. No contiene datos reales.</p>
        </div>
      </section>

      <section className="landing-benefitbar" aria-label="Lo esencial de Mi Salud" data-reveal>
        <div><strong>Un solo lugar</strong><span>para tu información cotidiana</span></div>
        <div><strong>Tu cuenta privada</strong><span>para ti y los perfiles que administras</span></div>
        <div><strong>A tu ritmo</strong><span>desde el celular o la computadora</span></div>
      </section>

      <section className="landing-section" id="funciones" data-reveal>
        <div className="landing-section-heading">
          <p className="eyebrow">Un espacio para organizarte</p>
          <h2>¿Qué puedes organizar con Mi Salud?</h2>
          <p>Empieza con lo que te resulte útil. Cada función está pensada para ayudarte a guardar y consultar tu propia información, no para sustituir la atención médica.</p>
        </div>
        <div className="feature-grid">
          {funciones.map((funcion) => (
            <article className="feature-card" key={funcion.numero} data-reveal>
              <span className="feature-icon" aria-hidden="true">{funcion.numero}</span>
              <h3>{funcion.titulo}</h3>
              <p>{funcion.texto}</p>
              <p className="feature-detail">{funcion.detalle}</p>
            </article>
          ))}
        </div>
        <p className="feature-footnote">Los recordatorios disponibles dependen de la configuración de tu cuenta y dispositivo.</p>
      </section>

      <section className="how-start" id="empezar" data-reveal>
        <div className="landing-section-heading">
          <p className="eyebrow">Tu primer paso</p>
          <h2>Primero crea tu cuenta. Después, organiza tu espacio.</h2>
          <p>El registro siempre es el comienzo. Así tus datos quedan asociados a tu cuenta y puedes volver a ellos al iniciar sesión.</p>
        </div>
        <div className="steps-grid">
          <article className="step-card" data-reveal>
            <span>1</span><div><h3>Regístrate</h3><p>Escribe tu nombre, correo y contraseña; acepta los avisos de privacidad y salud.</p></div>
          </article>
          <article className="step-card" data-reveal>
            <span>2</span><div><h3>Confirma tu correo</h3><p>Abre el mensaje de confirmación y activa tu cuenta antes de iniciar sesión.</p></div>
          </article>
          <article className="step-card" data-reveal>
            <span>3</span><div><h3>Añade tus datos</h3><p>Registra citas, medicamentos o mediciones reales cuando estés listo. No se cargan datos ficticios.</p></div>
          </article>
        </div>
        <Link className="btn btn-principal" href="/login?modo=crear">Comenzar con mi cuenta</Link>
      </section>

      <section className="privacy-section" id="privacidad" data-reveal>
        <div className="privacy-copy">
          <p className="eyebrow">Privacidad desde el inicio</p>
          <h2>Tu información no aparece en esta página pública.</h2>
          <p>Tu espacio está detrás de tu cuenta. Inicia sesión para consultar y gestionar la información asociada a ti.</p>
          <ul>
            <li>Los datos de cada cuenta están protegidos por controles de acceso.</li>
            <li>Los documentos se guardan en almacenamiento privado.</li>
            <li>Puedes administrar o eliminar tu cuenta desde la aplicación.</li>
          </ul>
        </div>
        <div className="privacy-preview" aria-label="Ejemplo de espacio personal protegido" data-reveal>
          <p className="device-eyebrow">TU ESPACIO</p>
          <h3>Una app más fácil de usar</h3>
          <p>Accede a tu cuenta y gestiona tus datos.</p>
          <div>✓ Tus citas guardadas</div>
          <div>✓ Avisos de medicamentos</div>
          <div>✓ Registro de mediciones</div>
        </div>
      </section>

      <section className="landing-install" data-reveal>
        <div>
          <p className="eyebrow">Acceso directo opcional</p>
          <h2>Si quieres, agrega Mi Salud a tu pantalla de inicio.</h2>
          <p>Primero regístrate y confirma tu correo. Después de iniciar sesión, puedes agregar Mi Salud a la pantalla de inicio desde el menú de tu navegador.</p>
        </div>
        <div className="install-platforms">
          <article className="install-platform" data-reveal>
            <p className="eyebrow">iPhone / iPad</p>
            <h3>Safari</h3>
            <ol>
              <li>Crea tu cuenta en Mi Salud e inicia sesión en Safari.</li>
              <li>Toca <strong>Compartir</strong> y elige <strong>Añadir a pantalla de inicio</strong>.</li>
              <li>Toca <strong>Añadir</strong>. Abre la app desde ese icono y usa tu correo y contraseña.</li>
            </ol>
          </article>
          <article className="install-platform" data-reveal>
            <p className="eyebrow">Android / computadora</p>
            <h3>Chrome o Edge</h3>
            <ol>
              <li>Crea tu cuenta e inicia sesión en Chrome o Edge.</li>
              <li>Abre el menú y selecciona <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</li>
              <li>Sigue las instrucciones y vuelve a entrar con tu correo y contraseña.</li>
            </ol>
          </article>
        </div>
      </section>

      <section className="about-section" id="nosotros" data-reveal>
        <div>
          <p className="eyebrow">Nuestro propósito</p>
          <h2>Acompañarte a organizarte, sin reemplazar a tu equipo de salud.</h2>
        </div>
        <div>
          <p>Mi Salud nace para hacer más sencillo guardar y encontrar la información que acompaña tu rutina: fechas, tratamientos, mediciones y antecedentes que tú decidas registrar.</p>
          <p>Su propósito es ayudarte a llegar más organizado a tus consultas y a llevar un registro personal. No diagnostica, no recomienda cambios de tratamiento y no sustituye el consejo ni la atención de profesionales de la salud.</p>
        </div>
      </section>

      <section className="landing-cta" data-reveal>
        <div>
          <h2>Empieza por crear tu cuenta.</h2>
          <p>Confirma tu correo y luego registra solo la información que quieras organizar.</p>
        </div>
        <Link className="btn btn-principal" href="/login?modo=crear">Crear mi cuenta <span aria-hidden="true">›</span></Link>
      </section>

      <footer className="landing-footer">
        <div className="footer-about">
          <Link href="/" className="landing-brand"><span className="marca-ico"><Icon name="salud" /></span><span>Mi Salud</span></Link>
          <p>Un espacio personal para organizar información cotidiana sobre tu salud.</p>
          <small>No sustituye la atención médica.</small>
        </div>
        <nav className="footer-links" aria-label="Enlaces del sitio">
          <strong>Explorar</strong>
          <Link href="#funciones">Funciones</Link>
          <Link href="#empezar">Cómo empezar</Link>
          <Link href="#nosotros">Nuestro propósito</Link>
        </nav>
        <nav className="footer-links" aria-label="Cuenta y privacidad">
          <strong>Tu espacio</strong>
          <Link href="/login?modo=crear">Crear cuenta</Link>
          <Link href="/login">Iniciar sesión</Link>
          <Link href="#privacidad">Privacidad</Link>
        </nav>
        <div className="footer-legal">
          <Link href="/privacidad">Política de privacidad</Link>
          <Link href="/terminos">Términos de uso</Link>
          <span>© Mi Salud · Uso personal</span>
        </div>
      </footer>
    </main>
  );
}
