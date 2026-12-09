import Link from "next/link";

export default function DatosSensibles() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Borrador para revisión legal</p>
      <h1>Autorización para tratar datos sensibles</h1>
      <p>Responsable: [RAZÓN SOCIAL], NIT [NIT]. Consultas y revocatorias: [CORREO DE CONTACTO]. Este texto es una base informativa y requiere revisión jurídica.</p>
      <p>La información sobre la salud es sensible. Al registrarla en Mi Salud, la persona usuaria autoriza expresamente su tratamiento para guardar, consultar, organizar y exportar los datos que ella misma aporta, de acuerdo con las funciones del servicio.</p>
      <p>La autorización es facultativa. No se debe registrar información médica de otra persona sin autorización válida de ella o de quien legalmente la represente. Para menores de edad se requiere especial protección de su interés superior y autorización de su representante, conforme a la normativa aplicable.</p>
      <p>La persona titular puede ejercer sus derechos y solicitar la revocatoria mediante [CORREO DE CONTACTO]. Los datos no deben utilizarse para diagnóstico, publicidad ni finalidades distintas a las informadas.</p>
      <Link href="/privacidad">Leer la política de privacidad</Link>
    </main>
  );
}
