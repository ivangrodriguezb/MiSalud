import Link from "next/link";
import { InstallButton } from "@/components/InstallButton";
import { Icon } from "@/components/Icon";

const funciones = [
  { numero: "01", titulo: "Citas médicas", texto: "Crea, edita y confirma citas. Adjunta documentos y registra resultados e indicaciones." },
  { numero: "02", titulo: "Calendario", texto: "Consulta el mes, la semana o el día. Identifica cada tipo de evento de un vistazo." },
  { numero: "03", titulo: "Medicamentos", texto: "Organiza horarios y dosis, marca cada toma y consulta tu registro cuando lo necesites." },
  { numero: "04", titulo: "Mi salud", texto: "Registra presión arterial, glucosa, peso, saturación, temperatura y pulso." },
  { numero: "05", titulo: "Historial médico", texto: "Reúne alergias, antecedentes, cirugías, consultas y tratamientos en un solo lugar." },
  { numero: "06", titulo: "Perfiles familiares", texto: "Guarda información básica y notas sobre tus familiares desde tu cuenta." },
];

export default function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="Mi Salud, inicio">
          <span className="marca-ico"><Icon name="salud" /></span>
          <span>Mi Salud</span>
        </Link>
        <nav className="landing-nav" aria-label="Navegación principal">
          <a href="#funciones">Qué puedes organizar</a>
          <a href="#nosotros">Sobre Mi Salud</a>
          <Link className="btn btn-secundario landing-login" href="/login">Iniciar sesión</Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">Tu salud, más cerca</p>
          <h1>Tu salud, más cerca y en orden.</h1>
          <p className="landing-lead">Organiza citas, medicamentos y mediciones desde tu celular o computadora, en un solo lugar.</p>
          <div className="landing-actions">
            <Link className="btn btn-principal" href="/login">Entrar o crear cuenta</Link>
            <InstallButton />
          </div>
          <ul className="landing-benefits">
            <li>Guía desde el navegador</li>
            <li>Tus datos son privados</li>
            <li>Pensada para ti y tu familia</li>
          </ul>
        </div>
        <div className="landing-device-wrap">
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

      <section className="landing-section" id="funciones">
        <div className="landing-section-heading">
          <p className="eyebrow">Todo más a mano</p>
          <h2>Todo lo importante, en un solo lugar.</h2>
          <p>Consulta lo que necesitas sin buscar entre papeles, notas y calendarios.</p>
        </div>
        <div className="feature-grid">
          {funciones.map((funcion) => (
            <article className="feature-card" key={funcion.numero}>
              <span className="feature-icon" aria-hidden="true">{funcion.numero}</span>
              <h3>{funcion.titulo}</h3>
              <p>{funcion.texto}</p>
            </article>
          ))}
        </div>
        <p className="feature-footnote">✓ Consulta tus avisos y recordatorios dentro de Mi Salud.</p>
      </section>

      <section className="privacy-section" id="privacidad">
        <div className="privacy-copy">
          <p className="eyebrow">Tu privacidad</p>
          <h2>Tus datos siguen siendo tuyos.</h2>
          <p>La información de tu cuenta está separada de esta página pública. Para entrar a tu espacio personal necesitas iniciar sesión.</p>
          <ul>
            <li>Solo puedes acceder a tu propio espacio.</li>
            <li>Tus documentos se guardan en almacenamiento privado.</li>
            <li>Puedes administrar o eliminar tu cuenta desde la aplicación.</li>
          </ul>
        </div>
        <div className="privacy-preview" aria-label="Ejemplo de espacio personal protegido">
          <p className="device-eyebrow">TU ESPACIO</p>
          <h3>Una app más fácil de usar</h3>
          <p>Accede a tu cuenta y gestiona tus datos.</p>
          <div>✓ Tus citas guardadas</div>
          <div>✓ Avisos de medicamentos</div>
          <div>✓ Registro de mediciones</div>
        </div>
      </section>

      <section className="landing-install">
        <div>
          <p className="eyebrow">En el celular o en la computadora</p>
          <h2>Mi Salud, a un toque.</h2>
          <p>Agrega Mi Salud a la pantalla de inicio de tu celular para volver sin tener que buscarla en el navegador.</p>
        </div>
        <div className="install-platforms">
          <article className="install-platform">
            <p className="eyebrow">iPhone / iPad</p>
            <h3>Safari</h3>
            <ol>
              <li>Abre Mi Salud en Safari.</li>
              <li>Toca <strong>Compartir</strong> y elige <strong>Añadir a pantalla de inicio</strong>.</li>
              <li>Toca <strong>Añadir</strong> para confirmar.</li>
            </ol>
          </article>
          <article className="install-platform">
            <p className="eyebrow">Android / computadora</p>
            <h3>Chrome o Edge</h3>
            <ol>
              <li>Abre el sitio en Chrome o Edge.</li>
              <li>Abre el menú y selecciona <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</li>
              <li>Sigue las instrucciones para confirmar.</li>
            </ol>
          </article>
          <InstallButton />
        </div>
      </section>

      <section className="about-section" id="nosotros">
        <div>
          <p className="eyebrow">Sobre Mi Salud</p>
          <h2>Una herramienta para acompañar tu rutina.</h2>
        </div>
        <div>
          <p>Mi Salud es una aplicación para ayudarte a organizar información cotidiana relacionada con tu cuidado: citas, medicamentos, mediciones y preferencias de accesibilidad.</p>
          <p>No reemplaza el consejo, el diagnóstico ni la atención de profesionales de la salud. Tú decides qué información registrar en tu cuenta.</p>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <h2>Tu salud, más a mano.</h2>
          <p>Abre Mi Salud desde tu navegador o pantalla de inicio.</p>
        </div>
        <Link className="btn btn-principal" href="/login">Abrir Mi Salud <span aria-hidden="true">›</span></Link>
      </section>

      <footer className="landing-footer">
        <Link href="/" className="landing-brand"><span className="marca-ico"><Icon name="salud" /></span><span>Mi Salud</span></Link>
        <span>© Mi Salud · Información de uso personal. No sustituye la atención médica.</span>
        <Link href="#privacidad">Privacidad</Link>
        <Link href="/login">Entrar</Link>
      </footer>
    </main>
  );
}
