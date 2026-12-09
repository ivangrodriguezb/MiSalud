"use client";
import Link from "next/link";
import { Icon, type IconName } from "./Icon";

type BtnProps = { variant?: "principal" | "secundario" | "neutro" | "peligro"; href?: string; onClick?: () => void; children: React.ReactNode; type?: "button" | "submit"; disabled?: boolean; full?: boolean; icon?: IconName };
export function Btn({ variant = "principal", href, onClick, children, type = "button", disabled, full, icon }: BtnProps) {
  const cls = `btn btn-${variant}${full ? " full" : ""}`;
  const inner = <>{icon && <Icon name={icon} size={18} />}{children}</>;
  if (href && !disabled) return <Link href={href} className={cls}>{inner}</Link>;
  return <button type={type} className={cls} onClick={onClick} disabled={disabled}>{inner}</button>;
}

type Tono = "azul" | "verde" | "rojo" | "gris" | "amarillo";
export function Badge({ children, tono = "azul", check }: { children: React.ReactNode; tono?: Tono; check?: boolean }) {
  return <span className={`badge badge-${tono}`}>{check && <Icon name="confirmar" size={13} />}{children}</span>;
}
export const tonoEstado = (e: string): Tono => {
  const s = e.toLowerCase();
  if (s.includes("confirmada") || s.includes("tomada") || s.includes("realizada")) return "verde";
  if (s.includes("omitida") || s.includes("cancelada")) return "rojo";
  if (s.includes("pendiente")) return "amarillo";
  return "gris";
};
const conCheck = (e: string) => /confirmada|tomada/i.test(e);

export function Titulo({ eyebrow, titulo, texto, accion, principal }: { eyebrow?: string; titulo: string; texto?: string; accion?: React.ReactNode; principal?: boolean }) {
  return (
    <div className={`titulo${principal ? " titulo-principal" : ""}`}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{titulo}</h1>
        {texto && <p className="sub">{texto}</p>}
      </div>
      {accion}
    </div>
  );
}

export function Campo({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`campo ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Vacio({ titulo, texto, icono = "documento" }: { titulo: string; texto?: string; icono?: IconName }) {
  return (
    <div className="vacio">
      <Icon name={icono} />
      <strong>{titulo}</strong>
      {texto && <span>{texto}</span>}
    </div>
  );
}

export function Aviso({ titulo, texto, tono = "verde" }: { titulo: string; texto?: string; tono?: "verde" | "azul" | "rojo" }) {
  return (
    <div className={`aviso aviso-${tono}`} role="status">
      <strong>{titulo}</strong>
      {texto && <span>{texto}</span>}
    </div>
  );
}

export function Fila({ href, titulo, sub, estado, children, icono }: { href?: string; titulo: string; sub?: string; estado?: string; children?: React.ReactNode; icono?: IconName }) {
  const body = (
    <>
      {icono && <span className="fila-ico" aria-hidden="true"><Icon name={icono} size={20} /></span>}
      <div className="fila-t"><strong>{titulo}</strong>{sub && <span>{sub}</span>}{estado && <span className="fila-estado"><Badge tono={tonoEstado(estado)} check={conCheck(estado)}>{estado}</Badge></span>}</div>
      {children}
      {href && <span className="chev"><Icon name="abrir" size={18} /></span>}
    </>
  );
  return href ? <Link href={href} className="fila">{body}</Link> : <div className="fila">{body}</div>;
}

export function Tarjeta({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`tarjeta ${className}`}>{children}</section>;
}

export function Seccion({ titulo, children, accion }: { titulo: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="seccion">
      <div className="seccion-h"><h2>{titulo}</h2>{accion}</div>
      {children}
    </section>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return <div className="cargando" role="status"><span className="spinner" aria-hidden="true" /><span>{texto}</span></div>;
}
export function ErrorMsg({ texto }: { texto: string }) { return <Aviso tono="rojo" titulo="No pudimos cargar tus datos" texto={texto} />; }

export function BtnIcono({ icon, label, onClick, peligro }: { icon: IconName; label: string; onClick: () => void; peligro?: boolean }) {
  return (
    <button type="button" className={`btn-icono${peligro ? " peligro" : ""}`} aria-label={label} title={label}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}>
      <Icon name={icon} size={20} />
    </button>
  );
}

export function Modal({ abierto, titulo, texto, onCerrar, children }: { abierto: boolean; titulo: string; texto?: string; onCerrar: () => void; children?: React.ReactNode }) {
  if (!abierto) return null;
  return (
    <div className="modal-fondo" onClick={onCerrar} role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <h2>{titulo}</h2>
        {texto && <p>{texto}</p>}
        <div className="modal-acc">{children}</div>
      </div>
    </div>
  );
}
