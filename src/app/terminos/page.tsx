import Link from "next/link";
import { RESPONSABLE as R } from "@/lib/legal";

export const metadata = { title: "Términos de uso" };

export default function Terminos() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Última actualización: {R.actualizacion}</p>
      <h1>Términos de uso</h1>
      <p>Mi Salud es una aplicación web creada por <b>{R.nombre}</b> ({R.ciudad}). Contacto: <a href={`mailto:${R.correo}`}>{R.correo}</a> · WhatsApp <a href={R.whatsappUrl}>{R.whatsapp}</a>. Al crear una cuenta aceptas estos términos.</p>

      <h2>1. Qué es y qué no es Mi Salud</h2>
      <p>Mi Salud te ayuda a organizar la información de salud que tú registras: citas, medicamentos, mediciones, antecedentes y la de tus familiares. <b>No es un servicio médico</b>: no diagnostica, no interpreta resultados, no recomienda ni cambia tratamientos y no reemplaza la atención de profesionales de la salud. Los recordatorios son una ayuda y pueden fallar (por ejemplo, si el celular no tiene conexión o bloqueó las notificaciones); no dependas solo de ellos para tomar medicamentos importantes. <b>En una emergencia, llama al 123.</b></p>

      <h2>2. Tu cuenta</h2>
      <p>Debes dar datos reales, mantener segura tu contraseña y avisarnos si crees que alguien más entró a tu cuenta. Eres responsable de la información que registres y de tener autorización para registrar datos de otras personas.</p>

      <h2>3. Uso permitido</h2>
      <p>No está permitido usar Mi Salud para fines ilegales, intentar acceder a cuentas ajenas, afectar el funcionamiento del servicio ni subir contenido que no sea tuyo o que no tengas derecho a compartir.</p>

      <h2>4. Costo y disponibilidad</h2>
      <p>Por ahora Mi Salud es gratuita. El servicio puede cambiar, tener interrupciones o dejar de ofrecerse; si eso pasa, procuraremos avisarte con anticipación para que puedas exportar tu información.</p>

      <h2>5. Eliminación de la cuenta</h2>
      <p>Puedes eliminar tu cuenta cuando quieras desde Perfil → Privacidad y datos. Antes puedes exportar tu historial.</p>

      <h2>6. Responsabilidad</h2>
      <p>Mi Salud se ofrece tal como está. En la medida en que la ley lo permita, el creador no responde por decisiones de salud tomadas con base en la información registrada en la app ni por fallas de servicios de terceros (internet, proveedores de nube o del celular).</p>

      <h2>7. Datos personales</h2>
      <p>El tratamiento de tus datos se rige por la <Link href="/privacidad">Política de privacidad</Link> y la <Link href="/datos">autorización de datos sensibles</Link>, conforme a la Ley 1581 de 2012.</p>

      <h2>8. Ley aplicable</h2>
      <p>Estos términos se rigen por las leyes de la República de Colombia.</p>
    </main>
  );
}
