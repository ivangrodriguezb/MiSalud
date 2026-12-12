"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "./Icon";
import { useAgendaFamilia } from "@/lib/hooks";
import { usePerfilActivo } from "@/lib/active-profile";
import { agendaDelDia, COLORES_PERFIL } from "@/lib/agenda";
import { hoy } from "@/lib/format";

/** Resumen de hoy para cada persona de la familia (solo aparece si la cuenta tiene más de un perfil). */
export function HoyFamilia() {
  const { perfiles, perfilActivoId } = usePerfilActivo();
  const { data } = useAgendaFamilia();
  const filas = useMemo(() => {
    if (!data || perfiles.length < 2) return [];
    const items = agendaDelDia(hoy(), data.citas, data.meds, data.tomas, data.eventos);
    const ahora = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "America/Bogota" });
    return perfiles
      .filter((p) => p.id !== perfilActivoId)
      .map((p, i) => {
        const suyos = items.filter((x) => x.perfil === p.id);
        const citas = suyos.filter((x) => x.tipo === "Cita").length;
        const pendientes = suyos.filter((x) => x.tipo === "Medicamento" && x.estado === "Pendiente").length;
        const proxima = suyos.find((x) => x.hora >= ahora && (x.estado === "Pendiente" || x.tipo === "Cita"));
        return { p, color: COLORES_PERFIL[perfiles.indexOf(p) % COLORES_PERFIL.length] ?? COLORES_PERFIL[i], citas, pendientes, proxima };
      });
  }, [data, perfiles, perfilActivoId]);
  if (!filas.length) return null;
  return (
    <section className="hoy-familia" aria-label="Hoy en la familia">
      <div className="hoy-familia-cab">
        <h2><Icon name="usuarios" size={20} />Hoy en la familia</h2>
        <Link href="/calendario">Ver calendario</Link>
      </div>
      <ul>
        {filas.map(({ p, color, citas, pendientes, proxima }) => (
          <li key={p.id} style={{ ["--c" as string]: color }}>
            <i aria-hidden="true" />
            <div>
              <b>{p.nombre.split(" ")[0]}</b>
              <span>
                {citas === 0 && pendientes === 0 ? "Nada pendiente hoy" : [citas ? `${citas} cita${citas > 1 ? "s" : ""}` : "", pendientes ? `${pendientes} dosis pendiente${pendientes > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}
                {proxima ? ` · próxima ${proxima.hora} ${proxima.titulo}` : ""}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
