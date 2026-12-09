"use client";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Seccion, Titulo, Vacio } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { cuando, estadoCita, hoy } from "@/lib/format";

export default function Citas() {
  const { data, loading, error } = useAgendaData();
  const prox = data?.citas.filter((c) => c.fecha >= hoy() && ["programada", "confirmada"].includes(c.estado)) ?? [];
  const ant = (data?.citas.filter((c) => !prox.includes(c)) ?? []).slice().reverse();
  return (
    <Shell titulo="Citas">
      <Titulo eyebrow="Agenda médica" titulo="Tus citas" texto="Organiza consultas y consulta las anteriores." accion={<Btn href="/citas/nueva" icon="anadir">Nueva cita</Btn>} principal />
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}
      <Seccion titulo="Próximas citas"><div className="lista">
        {prox.map((c) => <Fila key={c.id} icono="cita" href={`/citas/${c.id}`} titulo={c.motivo || "Cita médica"} sub={`${cuando(c.fecha, c.hora)} · ${c.institucion || c.medico}`} estado={estadoCita[c.estado]} />)}
        {data && !prox.length && <Vacio titulo="No tienes citas próximas" texto="Registra una con el botón Nueva cita." icono="cita" />}
      </div></Seccion>
      <Seccion titulo="Citas anteriores"><div className="lista">
        {data && !ant.length && <p className="sub">Aquí aparecerán tus citas pasadas.</p>}
        {ant.map((c) => <Fila key={c.id} icono={c.estado === "realizada" ? "documento" : "cita"} href={c.estado === "realizada" ? `/citas/${c.id}/resultados` : `/citas/${c.id}`} titulo={c.motivo || "Cita médica"} sub={`${cuando(c.fecha, c.hora)} · ${c.medico}`} estado={estadoCita[c.estado]} />)}
      </div></Seccion>
    </Shell>
  );
}
