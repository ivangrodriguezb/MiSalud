"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, Titulo, Vacio } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { usePerfilActivo } from "@/lib/active-profile";
import { useAgendaData } from "@/lib/hooks";
import { edad } from "@/lib/format";
import { nombreContacto, telefonoDe } from "@/lib/salud-utils";
import { pdfFicha } from "@/lib/pdf";

export default function Emergencia() {
  const { perfilActivo, loading } = usePerfilActivo();
  const { data } = useAgendaData();
  const [qr, setQr] = useState("");
  const [generando, setGenerando] = useState(false);
  const meds = (data?.meds ?? []).filter((m) => m.activo);
  const tel = telefonoDe(perfilActivo?.contacto_emergencia);

  useEffect(() => {
    if (!perfilActivo) return;
    // El QR guarda el texto directamente: no abre ningún enlace ni expone datos en internet.
    const texto = [
      "FICHA DE EMERGENCIA · MI SALUD",
      `Nombre: ${perfilActivo.nombre}`,
      perfilActivo.fecha_nacimiento ? `Nacimiento: ${perfilActivo.fecha_nacimiento}` : "",
      perfilActivo.grupo_sanguineo ? `Grupo sanguíneo: ${perfilActivo.grupo_sanguineo}` : "",
      `Alergias: ${perfilActivo.alergias || "No registradas"}`,
      perfilActivo.condiciones ? `Condiciones: ${perfilActivo.condiciones}` : "",
      meds.length ? `Medicamentos: ${meds.map((m) => `${m.nombre} ${m.dosis ?? ""} ${m.unidad}`.trim()).join("; ")}` : "",
      perfilActivo.contacto_emergencia ? `Contacto: ${perfilActivo.contacto_emergencia}` : "",
    ].filter(Boolean).join("\n").slice(0, 900);
    QRCode.toDataURL(texto, { margin: 1, width: 260, color: { dark: "#19351f", light: "#ffffff" } }).then(setQr).catch(() => setQr(""));
  }, [perfilActivo, meds.map((m) => m.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Shell titulo="Emergencia" back="/app"><Cargando /></Shell>;
  if (!perfilActivo) return <Shell titulo="Emergencia" back="/app"><Vacio titulo="Primero crea tu perfil" texto="Ve a Perfil y crea tu perfil para tener tu ficha de emergencia." icono="perfil" /></Shell>;

  return (
    <Shell titulo="Ficha de emergencia" back="/app">
      <div className="no-imprimir">
        <Titulo eyebrow="Emergencia" titulo="Ficha de emergencia" texto="Muéstrala si necesitas ayuda. Guárdala en PDF para enviarla o imprimirla y llevarla en la billetera." />
      </div>
      {tel && (
        <a className="btn-llamar no-imprimir" href={`tel:${tel}`}>
          <Icon name="telefono" size={26} />
          <span><b>Llamar a {nombreContacto(perfilActivo.contacto_emergencia) || "mi contacto"}</b><small>{tel}</small></span>
        </a>
      )}
      <section className="ficha">
        <div className="ficha-cab">
          <span className="ficha-ico"><Icon name="salud" size={22} /></span>
          <div><p>FICHA DE EMERGENCIA</p><h2>{perfilActivo.nombre}</h2></div>
        </div>
        <dl className="ficha-datos">
          <div><dt>Nacimiento</dt><dd>{edad(perfilActivo.fecha_nacimiento)}</dd></div>
          <div><dt>Grupo sanguíneo</dt><dd>{perfilActivo.grupo_sanguineo || "—"}</dd></div>
          <div className="ancho alerta"><dt>Alergias</dt><dd>{perfilActivo.alergias || "No registradas"}</dd></div>
          <div className="ancho"><dt>Condiciones</dt><dd>{perfilActivo.condiciones || "No registradas"}</dd></div>
          <div className="ancho"><dt>Medicamentos actuales</dt><dd>{meds.length ? meds.map((m) => `${m.nombre} ${m.dosis ?? ""} ${m.unidad}`).join(" · ") : "Ninguno registrado"}</dd></div>
          <div className="ancho"><dt>Contacto de emergencia</dt><dd>{perfilActivo.contacto_emergencia || "No registrado"}</dd></div>
        </dl>
        {qr && <div className="ficha-qr">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={qr} alt="Código QR con la ficha de emergencia" width={150} height={150} /><small>Escanéalo con la cámara del celular para leer esta ficha.</small></div>}
      </section>
      <div className="grupo grid2 no-imprimir">
        <Btn full icon="documento" disabled={generando} onClick={async () => { setGenerando(true); try { await pdfFicha(perfilActivo, meds, qr || undefined); } finally { setGenerando(false); } }}>{generando ? "Preparando PDF…" : "Guardar en PDF"}</Btn>
        <Btn full variant="secundario" icon="perfil" href={`/perfil/familia/${perfilActivo.id}`}>Completar mis datos</Btn>
      </div>
      <p className="sub no-imprimir">El código QR guarda el texto de la ficha dentro de la imagen: no abre páginas ni comparte tus datos en internet.</p>
    </Shell>
  );
}
