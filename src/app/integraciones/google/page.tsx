"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Cargando, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import { usePerfilActivo } from "@/lib/active-profile";
import { hoy } from "@/lib/format";
import type { Cita } from "@/lib/agenda";
import { descargarIcs, enlaceGoogleCalendar, type CitaExport } from "@/lib/calendario-export";
import { fechaCorta } from "@/lib/format";

export default function CalendarioExterno() {
  const { perfiles } = usePerfilActivo();
  const [listo, setListo] = useState("");
  // Citas próximas de TODA la familia; las de otras personas llevan su nombre.
  const otros = new Map(perfiles.filter((p) => !p.es_titular).map((p) => [p.id, p.nombre.split(" ")[0]]));
  const { data, loading } = useLoad(async (sb) => {
    const { data, error } = await sb.from("citas").select("*")
      .in("estado", ["programada", "confirmada"]).gte("fecha", hoy()).order("fecha").order("hora");
    if (error) throw new Error(error.message);
    return ((data ?? []) as Cita[]).map((c): CitaExport => ({ ...c, para: c.perfil_id ? otros.get(c.perfil_id) : undefined }));
  }, `familia-${perfiles.length}`);

  return (
    <Shell titulo="Calendario del celular" back="/perfil">
      <Titulo eyebrow="Integraciones" titulo="Lleva las citas de la familia a tu calendario" texto="Agrega las próximas citas de todos tus perfiles a Google Calendar, al calendario del iPhone o a Outlook. Es gratis y no necesitas conectar ninguna cuenta." />
      <Tarjeta><strong>Privacidad</strong><span className="sub">En tu calendario solo aparece “Cita médica” y, si es de un familiar, su nombre; la fecha, la hora y el lugar. Nunca diagnósticos ni medicamentos.</span></Tarjeta>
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
                <div className="fila-t"><strong>{c.motivo || "Cita médica"}{c.para ? ` · ${c.para}` : ""}</strong><span>{fechaCorta(c.fecha)} · {c.hora?.slice(0, 5)} · {c.medico}</span></div>
                <span className="badge badge-verde">Agregar a Google</span>
              </a>
            ))}
          </div>
        </>
      )}
    </Shell>
  );
}
