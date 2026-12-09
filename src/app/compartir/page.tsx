import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { decodificar, codificar, enlacesGoogle, tituloEvento } from "@/lib/compartir";

export const metadata: Metadata = {
  title: "Recordatorio compartido · Mi Salud",
  description: "Te compartieron un recordatorio de salud. Agrégalo a tu calendario en un toque.",
  robots: { index: false, follow: false },
};

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (f: string) => { const [y, m, d] = f.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };
const hora12 = (h: string) => { const [hh, mm] = h.split(":").map(Number); return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "a. m." : "p. m."}`; };

export default async function Compartir({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const r = decodificar(d);
  return (
    <main className="comp">
      <Link href="/" className="comp-marca"><span className="marca-ico"><Icon name="salud" size={20} /></span>Mi Salud</Link>
      {!r ? (
        <section className="comp-card">
          <h1>Este enlace no funciona</h1>
          <p className="sub">Puede que se haya copiado incompleto. Pídele a quien te lo envió que lo comparta de nuevo.</p>
        </section>
      ) : (
        <section className="comp-card">
          <p className="comp-tag"><Icon name={r.t === "cita" ? "cita" : "dosis"} size={16} />{r.t === "cita" ? "Cita médica" : "Medicamento"}</p>
          <h1>{tituloEvento(r)}</h1>
          <ul className="comp-datos">
            <li><Icon name="cita" size={18} /><span>{r.t === "cita" ? fechaLarga(r.f) : `Todos los días desde el ${fechaLarga(r.f)}${r.fin ? ` hasta el ${fechaLarga(r.fin)}` : ""}`}</span></li>
            <li><Icon name="reloj" size={18} /><span>{r.h.map(hora12).join(" · ")}</span></li>
            {r.l && <li><Icon name="ubicacion" size={18} /><span>{r.l}</span></li>}
            {r.de && <li><Icon name="documento" size={18} /><span>{r.de}</span></li>}
          </ul>
          <h2>Guárdalo en tu calendario</h2>
          <p className="sub">Elige el calendario de tu celular. Te avisará {r.t === "cita" ? "una hora antes de la cita" : "a la hora de cada toma"}.</p>
          {enlacesGoogle(r).map((g) => (
            <a key={g.hora} className="btn btn-principal full" href={g.url} target="_blank" rel="noopener noreferrer">
              <Icon name="externo" size={18} />Google Calendar{r.h.length > 1 ? ` · ${hora12(g.hora)}` : ""}
            </a>
          ))}
          <a className="btn btn-secundario full" href={`/api/ics?d=${codificar(r)}`}><Icon name="abajo" size={18} />iPhone, Outlook u otro calendario</a>
          {r.t === "med" && r.h.length > 1 && <p className="sub">En Google Calendar agrega cada hora por separado. En iPhone quedan todas de una vez.</p>}
        </section>
      )}
      <section className="comp-pie">
        <p><b>Mi Salud</b> es gratis. Organiza citas, medicamentos y controles de toda la familia.</p>
        <Link className="btn btn-neutro" href="/login?modo=crear">Crear mi cuenta gratis</Link>
      </section>
    </main>
  );
}
