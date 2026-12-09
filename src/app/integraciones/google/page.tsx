"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Cargando, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { usePerfilActivo } from "@/lib/active-profile";
import { hoy } from "@/lib/format";
import type { Cita } from "@/lib/agenda";
import { descargarIcs, enlaceGoogleCalendar } from "@/lib/calendario-export";
import { fechaCorta } from "@/lib/format";

export default function CalendarioExterno() {
  const { perfilActivoId } = usePerfilActivo();
  const [listo, setListo] = useState("");
  const { data, loading } = useLoad(async (sb) => {
    if (!perfilActivoId) return [] as Cita[];
    const { data, error } = await sb.from("citas").select("*").eq("perfil_id", perfilActivoId)
      .in("estado", ["programada", "confirmada"]).gte("fecha", hoy()).order("fecha").order("hora");
    if (error) throw new Error(error.message);
    return (data ?? []) as Cita[];
  }, perfilActivoId ?? "sin-perfil");

  return (
    <Shell titulo="Calendario del celular" back="/perfil">
      <Titulo eyebrow="Integraciones" titulo="Lleva tus citas a tu calendario" texto="Agrega tus próximas citas a Google Calendar, al calendario del iPhone o a Outlook. Es gratis y no necesitas conectar ninguna cuenta." />
      <Tarjeta><strong>Privacidad</strong><span className="sub">En tu calendario solo aparece “Cita médica”, la fecha, la hora y el lugar. Nunca diagnósticos ni medicamentos.</span></Tarjeta>
      {loading && <Cargando />}
      {data && data.length === 0 && <Vacio icono="cita" titulo="No tienes citas próximas" texto="Cuando registres una cita, podrás agregarla a tu calendario desde aquí o desde el detalle de la cita." />}
      {data && data.length > 0 && (
        <>
          <Btn full icon="cita" onClick={() => { descargarIcs(data); setListo("Se descargó el archivo. Ábrelo y elige tu calendario para importar las citas."); }}>
            Descargar todas ({data.length}) para mi calendario
          </Btn>
          {listo && <Aviso titulo="Listo" texto={listo} />}
          <p className="sub">O agrégalas una por una a Google Calendar:</p>
          <div className="lista">
            {data.map((c) => (
              <a key={c.id} className="fila" href={enlaceGoogleCalendar(c)} target="_blank" rel="noopener noreferrer">
                <div className="fila-t"><strong>{c.motivo || "Cita médica"}</strong><span>{fechaCorta(c.fecha)} · {c.hora?.slice(0, 5)} · {c.medico}</span></div>
                <span className="badge badge-verde">Agregar a Google</span>
              </a>
            ))}
          </div>
        </>
      )}
    </Shell>
  );
}
