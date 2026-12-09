"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Titulo, Vacio } from "@/components/ui";
import { useAgendaData } from "@/lib/hooks";
import { agendaDelDia, COLOR_TIPO, semanaDe, type TipoEv } from "@/lib/agenda";
import { cap, encabezadoDia, hoy, iso, mesLargo, parse, suma } from "@/lib/format";

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

export default function Calendario() {
  const { data, loading, error } = useAgendaData();
  const [vista, setVista] = useState<"mes" | "semana" | "dia">("mes");
  const [sel, setSel] = useState(hoy());
  const d = parse(sel);
  const items = (f: string) => (data ? agendaDelDia(f, data.citas, data.meds, data.tomas, data.eventos) : []);

  const mover = (n: number) => {
    if (vista === "mes") { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); setSel(iso(x)); }
    else setSel(suma(sel, vista === "semana" ? 7 * n : n));
  };
  const primero = new Date(d.getFullYear(), d.getMonth(), 1);
  const offset = (primero.getDay() + 6) % 7;
  const total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const celdas = Array.from({ length: Math.ceil((offset + total) / 7) * 7 }, (_, i) => {
    const n = i - offset + 1;
    return n >= 1 && n <= total ? iso(new Date(d.getFullYear(), d.getMonth(), n)) : null;
  });

  const Celda = ({ f }: { f: string | null }) => {
    if (!f) return <div className="cal-c fuera" />;
    const tipos = Array.from(new Set(items(f).map((x) => x.tipo))).slice(0, 3) as TipoEv[];
    return (
      <button className={`cal-c${f === hoy() ? " hoy" : ""}${f === sel ? " sel" : ""}`} onClick={() => setSel(f)} aria-label={encabezadoDia(f)} style={{ cursor: "pointer" }}>
        {parse(f).getDate()}
        <span className="puntos">{tipos.map((t) => <i key={t} style={{ background: COLOR_TIPO[t] }} />)}</span>
      </button>
    );
  };
  const dia = items(sel);
  const semana = semanaDe(sel);

  return (
    <Shell titulo="Calendario" back="/app">
      <Titulo eyebrow="Agenda" titulo={vista === "mes" ? `${cap(mesLargo(d.getMonth()))} ${d.getFullYear()}` : encabezadoDia(sel).toLowerCase().replace(/^./, (c) => c.toUpperCase())} />
      <div className="nav-cal">
        <div className="seg">
          {(["mes", "semana", "dia"] as const).map((v) => <button key={v} className={vista === v ? "on" : ""} onClick={() => setVista(v)}>{cap(v === "dia" ? "día" : v)}</button>)}
        </div>
        <div className="seg">
          <button onClick={() => mover(-1)} aria-label="Anterior"><Icon name="atras" size={18} /></button>
          <button onClick={() => setSel(hoy())}>Hoy</button>
          <button onClick={() => mover(1)} aria-label="Siguiente"><Icon name="abrir" size={18} /></button>
        </div>
      </div>
      {loading && <Cargando />}{error && <ErrorMsg texto={error} />}

      {vista === "mes" && <div className="cal">{DIAS.map((x) => <div key={x} className="cal-d">{x}</div>)}{celdas.map((f, i) => <Celda key={i} f={f} />)}</div>}
      {vista === "semana" && <div className="cal">{semana.map((f, i) => <div key={f}><div className="cal-d">{DIAS[i]}</div><Celda f={f} /></div>)}</div>}

      <div className="leyenda-tipos">{(Object.keys(COLOR_TIPO) as TipoEv[]).map((t) => <span key={t}><i style={{ background: COLOR_TIPO[t] }} />{t}</span>)}</div>

      <h2 style={{ fontSize: 19 }}>{encabezadoDia(sel)}</h2>
      <div className="lista">
        {dia.map((x) => <Fila key={x.key} icono={x.tipo === "Medicamento" ? "dosis" : x.tipo === "Cita" ? "cita" : "aviso"} href={x.href} titulo={`${x.hora ? x.hora + " · " : ""}${x.titulo}`} sub={x.sub} estado={x.estado || x.tipo} />)}
        {data && !dia.length && <Vacio titulo="Sin eventos este día" icono="cita" />}
      </div>
      <div className="grupo grid2"><Btn href="/citas/nueva" icon="anadir">Nueva cita</Btn><Btn variant="secundario" href="/integraciones/google" icon="cita">Pasar a mi calendario</Btn></div>
    </Shell>
  );
}
