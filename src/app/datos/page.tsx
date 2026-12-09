import Link from "next/link";
import { RESPONSABLE as R } from "@/lib/legal";

export const metadata = { title: "Autorización de datos sensibles" };

export default function DatosSensibles() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Mi Salud</Link>
      <p className="eyebrow">Última actualización: {R.actualizacion}</p>
      <h1>Autorización para tratar datos sensibles de salud</h1>
      <p>Al crear tu cuenta y marcar la casilla correspondiente, autorizas de forma <b>previa, expresa e informada</b> a <b>{R.nombre}</b>, responsable de Mi Salud ({R.ciudad}, <a href={`mailto:${R.correo}`}>{R.correo}</a>), para tratar la información de salud que registres.</p>
      <h2>Qué autorizas</h2>
      <p>Guardar, consultar, organizar, mostrarte y exportar los datos de salud que tú mismo aportes (citas, medicamentos, mediciones, antecedentes y documentos), y usarlos para enviarte los recordatorios que actives. Nada más.</p>
      <h2>Debes saber que</h2>
      <p>Los datos de salud son sensibles y <b>no estás obligado a entregarlos</b>: la autorización es facultativa y puedes usar la app registrando solo lo que quieras. Puedes revocarla en cualquier momento eliminando tu cuenta o escribiendo a <a href={`mailto:${R.correo}`}>{R.correo}</a>. Si registras datos de otra persona, debes tener su autorización o ser su representante legal; en el caso de menores de edad, prima su interés superior.</p>
      <h2>Tus derechos</h2>
      <p>Conocer, actualizar, corregir y suprimir tus datos, pedir prueba de esta autorización y presentar quejas ante la Superintendencia de Industria y Comercio. Más detalles en la <Link href="/privacidad">Política de privacidad</Link>.</p>
    </main>
  );
}
