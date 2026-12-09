"use client";
import { useState } from "react";
import { Btn, Modal } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { enlaceCompartir, tituloEvento, type Recordatorio } from "@/lib/compartir";

// Botón para enviar un recordatorio a un familiar. Quien lo recibe abre el enlace
// y lo guarda en su propio calendario, sin crear cuenta.
export function CompartirRecordatorio({ rec }: { rec: Recordatorio }) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const url = () => enlaceCompartir(window.location.origin, rec);
  const texto = () => `Te comparto este recordatorio de Mi Salud: ${tituloEvento(rec)}. Ábrelo y guárdalo en tu calendario para que te avise ${url()}`;
  const puedeCompartir = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function compartirNativo() {
    try { await navigator.share({ title: tituloEvento(rec), text: `Te comparto este recordatorio de Mi Salud: ${tituloEvento(rec)}`, url: url() }); setAbierto(false); } catch { /* la persona canceló */ }
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(url()); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { window.prompt("Copia este enlace", url()); }
  }

  return (
    <>
      <Btn variant="secundario" full icon="compartir" onClick={() => setAbierto(true)}>Compartir con un familiar</Btn>
      <Modal
        abierto={abierto}
        titulo="Compartir recordatorio"
        texto="Envía este enlace a quien acompaña o cuida. Al abrirlo puede guardarlo en el calendario de su celular y le llegará el aviso. No necesita cuenta."
        onCerrar={() => setAbierto(false)}
      >
        <a className="btn btn-principal full" href={`https://wa.me/?text=${encodeURIComponent(abierto ? texto() : "")}`} target="_blank" rel="noopener noreferrer" onClick={() => setAbierto(false)}>
          <Icon name="whatsapp" size={18} />Enviar por WhatsApp
        </a>
        {puedeCompartir && <Btn variant="secundario" full icon="compartir" onClick={compartirNativo}>Otras aplicaciones</Btn>}
        <Btn variant="neutro" full icon={copiado ? "confirmar" : "copiar"} onClick={copiar}>{copiado ? "Enlace copiado" : "Copiar enlace"}</Btn>
      </Modal>
    </>
  );
}
