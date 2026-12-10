import Link from "next/link";
import { RESPONSABLE as R } from "@/lib/legal";

export const metadata = { title: "Política de privacidad" };

export default function AvisoPrivacidad() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Última actualización: {R.actualizacion}</p>
      <h1>Política de privacidad y tratamiento de datos</h1>

      <h2>1. Responsable del tratamiento</h2>
      <p><b>{R.nombre}</b>, {R.tipo}, con domicilio en {R.ciudad}, creador de Mi Salud.<br />
        Correo: <a href={`mailto:${R.correo}`}>{R.correo}</a> · WhatsApp: <a href={R.whatsappUrl}>{R.whatsapp}</a></p>

      <h2>2. Qué información tratamos</h2>
      <p>Los datos de tu cuenta (nombre, correo y contraseña cifrada) y la información que tú decidas registrar: citas, medicamentos, tomas, mediciones, antecedentes, contacto de emergencia, documentos y perfiles de familiares. La información de salud es un <b>dato sensible</b> según la Ley 1581 de 2012, y solo la tratamos con tu autorización explícita, que otorgas al crear la cuenta.</p>

      <h2>3. Para qué la usamos</h2>
      <p>Únicamente para prestarte las funciones de Mi Salud: guardar y organizar tu información, mostrártela, enviarte los recordatorios que actives y generar los archivos que tú pidas (por ejemplo, el resumen para el médico). No vendemos tus datos, no los usamos para publicidad, no los compartimos con terceros para fines comerciales y Mi Salud no diagnostica ni recomienda tratamientos.</p>

      <h2>4. Datos de otras personas</h2>
      <p>Si registras información de un familiar, debes contar con su autorización o ser su representante legal. Para menores de edad se respeta su interés superior y se requiere la autorización de quien tenga su representación.</p>

      <h2>5. Dónde se guarda y cómo se protege</h2>
      <p>La información se almacena en servicios de nube de Supabase y Vercel, cuyos servidores pueden estar fuera de Colombia (por ejemplo, en Estados Unidos). Cada cuenta solo puede ver sus propios datos gracias a controles de acceso, las conexiones van cifradas y los documentos se guardan en almacenamiento privado. Ningún servicio en internet tiene riesgo cero, pero aplicamos medidas razonables para proteger tu información.</p>
      <p><b>Estadísticas de uso.</b> Contamos las visitas a las páginas de forma anónima, sin cookies y sin guardar tu dirección de internet: solo registramos la página, el tipo de dispositivo y de qué sitio llegaste, con una huella que cambia cada día y no permite identificarte. El administrador ve cuántas cuentas existen, cuándo se crearon y cuántos registros tiene cada una, pero no el contenido de tu información de salud.</p>

      <h2>6. Tus derechos</h2>
      <p>Como titular puedes conocer, actualizar y corregir tus datos; pedir prueba de la autorización; saber cómo se han usado; revocar la autorización o pedir que se supriman; acceder a ellos de forma gratuita y presentar quejas ante la Superintendencia de Industria y Comercio (SIC). Muchos de estos derechos los ejerces tú mismo dentro de la app: puedes editar tus datos, exportar tu historial y eliminar tu cuenta desde Perfil → Privacidad y datos.</p>

      <h2>7. Cómo presentar consultas y reclamos</h2>
      <p>Escribe a <a href={`mailto:${R.correo}`}>{R.correo}</a> indicando tu nombre, el correo de tu cuenta y tu solicitud. Las consultas se responden en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles, como establece la Ley 1581 de 2012.</p>

      <h2>8. Conservación</h2>
      <p>Guardamos tu información mientras tengas la cuenta activa. Si eliminas tu cuenta, se borran tus datos y documentos, salvo lo que la ley obligue a conservar.</p>

      <h2>9. Cambios</h2>
      <p>Si cambiamos esta política, actualizaremos la fecha de arriba y, si el cambio es importante, te lo informaremos dentro de la app.</p>

      <p><Link href="/datos">Autorización para tratar datos sensibles</Link> · <Link href="/terminos">Términos de uso</Link></p>
    </main>
  );
}
