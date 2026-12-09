import Link from "next/link";

export default function Terminos() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Borrador para revisión legal</p>
      <h1>Términos de uso</h1>
      <p>Prestador: [RAZÓN SOCIAL], NIT [NIT]. Contacto: [CORREO DE CONTACTO]. Este borrador requiere revisión legal antes de publicar el servicio.</p>
      <h2>Alcance del servicio</h2>
      <p>Mi Salud ayuda a organizar la información que registra la persona usuaria. No presta servicios médicos, no diagnostica, no interpreta resultados y no reemplaza la orientación de profesionales de salud.</p>
      <h2>Uso responsable</h2>
      <p>La persona usuaria es responsable de mantener seguros sus medios de acceso, revisar la exactitud de la información registrada y obtener las autorizaciones necesarias antes de incluir datos de terceros.</p>
      <h2>Disponibilidad y eliminación</h2>
      <p>El servicio puede cambiar o interrumpirse. La persona usuaria puede solicitar la eliminación de su cuenta desde Perfil → Privacidad y datos. Consulta también el <Link href="/privacidad">Aviso de privacidad</Link> y la página de <Link href="/datos">datos sensibles</Link>.</p>
      <h2>Contacto</h2>
      <p>Para consultas sobre estos términos: [CORREO DE CONTACTO].</p>
    </main>
  );
}
