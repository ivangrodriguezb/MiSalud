"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { Btn, Cargando, ErrorMsg, Fila, Titulo, Vacio } from "@/components/ui";
import { useAgendaFamilia } from "@/lib/hooks";
import { usePerfilActivo } from "@/lib/active-profile";
import { agendaDelDia, COLOR_TIPO, COLORES_PERFIL, semanaDe, type ItemAgenda, type TipoEv } from "@/lib/agenda";
import { cap, encabezadoDia, hoy, iso, mesLargo, parse, suma } from "@/lib/format";

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

export default function Calendario() {
  const { data, loading, error } = useAgendaFamilia();
  const { perfiles, perfilActivoId } = usePerfilActivo();
  const [vista, setVista] = useState<"mes" | "semana" | "dia">("mes");
  const [sel, setSel] = useState(hoy());
  // Personas ocultas en el calendario (por defecto se ve toda la familia).
  const [ocultos, setOcultos] = useState<string[]>([]);
  const d = parse(sel);

  const familia = perfiles.length > 1;
  const color = useMemo(() => new Map(perfiles.map((p, i) => [p.id, COLORES_PERFIL[i % COLORES_PERFIL.length]])), [perfiles]);
  const nombre = useMemo(() => new Map(perfiles.map((p) => [p.id, p.nombre.split(" ")[0]])), [perfiles]);

  const items = (f: string): ItemAgenda[] =>
    data ? agendaDelDia(f, data.citas, data.meds, data.tomas, data.eventos).filter((x) => !x.perfil || !ocultos.includes(x.perfil)) : [];

  const alternar = (id: string) => setOcultos((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const soloUno = (id: string) => setOcultos(perfiles.filter((p) => p.id !== id).map((p) => p.id));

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

  // En modo familia los puntos muestran DE QUIÉN es cada evento; con una sola persona, de qué tipo es.
  const puntosDe = (f: string) => {
    const lista = items(f);
    return familia
      ? Array.from(new Set(lista.map((x) => x.perfil ?? ""))).slice(0, 4).map((p) => ({ k: p, c: color.get(p) ?? "#4e6152" }))
      : Array.from(new Set(lista.map((x) => x.tipo))).slice(0, 3).map((t) => ({ k: t, c: COLOR_TIPO[t as TipoEv] }));
  };

  const Celda = ({ f }: { f: string | null }) => {
    if (!f) return <div className="cal-c fuera" />;
    const puntos = puntosDe(f);
    return (
      <button className={`cal-c${f === hoy() ? " hoy" : ""}${f === sel ? " sel" : ""}`} onClick={() => setSel(f)} aria-label={`${encabezadoDia(f)}, ${items(f).length} eventos`} style={{ cursor: "pointer" }}>
        {parse(f).getDate()}
        <span className="puntos">{puntos.map((p) => <i key={p.k} style={{ background: p.c }} />)}</span>
      </button>
    );
  };
  const dia = items(sel);
  const semana = semanaDe(sel);

  return (
    <Shell titulo="Calendario" back="/app">
      <Titulo eyebrow={familia ? "Calendario de la familia" : "Agenda"} titulo={vista === "mes" ? `${cap(mesLargo(d.getMonth()))} ${d.getFullYear()}` : encabezadoDia(sel).toLowerCase().replace(/^./, (c) => c.toUpperCase())} />

      {familia && (
        <div className="cal-familia" role="group" aria-label="Personas que se ven en el calendario">
          <p className="sub">Toca un nombre para mostrarlo u ocultarlo. Los avisos de todos te llegan a ti.</p>
          <div className="cal-personas">
            <button type="button" className={`cal-persona todos${ocultos.length === 0 ? " on" : ""}`} onClick={() => setOcultos([])}>
              <Icon name="usuarios" size={18} />Toda la familia
            </button>
            {perfiles.map((p) => {
              const on = !ocultos.includes(p.id);
              return (
                <button key={p.id} type="button" className={`cal-persona${on ? " on" : ""}`} onClick={() => alternar(p.id)} onDoubleClick={() => soloUno(p.id)} aria-pressed={on} style={{ ["--c" as string]: color.get(p.id) }}>
                  <i aria-hidden="true" />{p.nombre.split(" ")[0]}{p.id === perfilActivoId && <small>tú</small>}
                </button>
              );
            })}
          </div>
        </div>
      )}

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

      {!familia && <div className="leyenda-tipos">{(Object.keys(COLOR_TIPO) as TipoEv[]).map((t) => <span key={t}><i style={{ background: COLOR_TIPO[t] }} />{t}</span>)}</div>}

      <h2 style={{ fontSize: 19 }}>{encabezadoDia(sel)}</h2>
      <div className="lista">
        {dia.map((x) => (
          <div key={x.key} className="cal-item" style={familia && x.perfil ? { ["--c" as string]: color.get(x.perfil) } : undefined}>
            <Fila
              icono={x.tipo === "Medicamento" ? "dosis" : x.tipo === "Cita" ? "cita" : "aviso"}
              href={x.href}
              titulo={`${x.hora ? x.hora + " · " : ""}${x.titulo}`}
              sub={familia && x.perfil ? `${nombre.get(x.perfil) ?? ""} · ${x.sub}` : x.sub}
              estado={x.estado || x.tipo}
            />
          </div>
        ))}
        {data && !dia.length && <Vacio titulo={ocultos.length ? "Nada este día para las personas que estás viendo" : "Sin eventos este día"} icono="cita" />}
      </div>
      <div className="grupo grid2"><Btn href="/citas/nueva" icon="anadir">Nueva cita</Btn><Btn variant="secundario" href="/integraciones/google" icon="cita">Pasar a mi calendario</Btn></div>
    </Shell>
  );
}
