"use client";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Seccion, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { dosisDelDia } from "@/lib/agenda";
import { diaLargo, hoy, parse, hhmm } from "@/lib/format";

export default function Medicamentos() {
  const { data, loading, error } = useAgendaData();
  const dosis = data ? dosisDelDia(data.meds, data.tomas, hoy()) : [];
  const d = parse(hoy());
  const activos = data?.meds.filter((m) => m.activo) ?? [];
  const bajos = activos.filter((m) => m.cantidad != null && m.cantidad <= 20);
  return (
    <Shell titulo="Medicamentos">
      <Titulo eyebrow="Seguimiento diario" titulo="Medicamentos" texto="Organiza tus tomas de hoy y tus tratamientos." accion={<Btn href="/medicamentos/nuevo" icon="anadir">Nuevo medicamento</Btn>} />
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}
      <Seccion titulo={`Hoy · ${diaLargo(d)} ${d.getDate()}`}><div className="lista">
        {dosis.map((x) => <Fila key={x.key} href={`/medicamentos/${x.med.id}`} titulo={`${x.hora} · Dosis ${x.hora < "12:00" ? "de la mañana" : "de la noche"}`} sub={`${x.med.nombre} · ${x.med.dosis ?? ""} ${x.med.unidad}`} estado={x.estado === "tomada" ? "✓ Tomada" : x.estado === "omitida" ? "Omitida" : "Pendiente"} />)}
        {data && !dosis.length && <Vacio titulo="Sin tomas programadas hoy" icono="dosis" />}
      </div></Seccion>
      <Seccion titulo="Tratamientos activos"><div className="lista">
        {activos.map((m) => <Fila key={m.id} href={`/medicamentos/${m.id}`} titulo={`${m.nombre} · ${m.dosis ?? ""} ${m.unidad}`} sub={`${m.frecuencia} · ${(m.horarios ?? []).map(hhmm).join(" y ")}`} estado={m.fecha_fin ? "Temporal" : "Permanente"} />)}
      </div></Seccion>
      {bajos[0] && <Tarjeta className="azul"><strong>Revisa tus existencias</strong><span className="sub">Quedan {bajos[0].cantidad} comprimidos registrados de {bajos[0].nombre}. Puedes configurar un aviso de reposición.</span></Tarjeta>}
    </Shell>
  );
}
