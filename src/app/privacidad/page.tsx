import Link from "next/link";

export default function AvisoPrivacidad() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Borrador para revisión legal</p>
      <h1>Política de privacidad</h1>
      <p>Responsable: [RAZÓN SOCIAL], NIT [NIT]. Contacto para consultas y solicitudes: [CORREO DE CONTACTO]. Este texto es un borrador y debe revisarse antes de publicar el servicio.</p>
      <h2>Información tratada</h2>
      <p>Mi Salud puede almacenar datos de cuenta y la información que la persona usuaria decida registrar, incluidos datos sensibles relacionados con citas, medicamentos, mediciones, antecedentes y documentos de salud.</p>
      <h2>Finalidades y autorización</h2>
      <p>La información se utiliza para ofrecer las funciones de organización solicitadas por la persona usuaria. Los datos de salud solo deben registrarse después de otorgar autorización expresa. No usamos estos datos para diagnosticar ni para publicidad.</p>
      <h2>Derechos</h2>
      <p>La persona titular puede solicitar consulta, actualización, corrección o supresión, y revocar la autorización cuando proceda, mediante [CORREO DE CONTACTO]. También puede revisar las opciones de privacidad dentro de su cuenta.</p>
      <h2>Conservación y seguridad</h2>
      <p>Los datos se conservan mientras sean necesarios para prestar el servicio o cumplir obligaciones aplicables. Se aplican controles de acceso, pero ningún servicio conectado a Internet puede garantizar riesgo cero.</p>
      <p>Tratamiento sujeto a la Ley 1581 de 2012 y sus normas reglamentarias, con revisión jurídica pendiente antes de uso comercial.</p>
      <Link href="/datos">Tratamiento de datos sensibles</Link>
    </main>
  );
}
