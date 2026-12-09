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

export function Badge({ children, tono = "azul" }: { children: React.ReactNode; tono?: "azul" | "verde" | "rojo" | "gris" }) {
  return <span className={`badge badge-${tono}`}>{tono === "verde" && <Icon name="confirmar" size={13} />}{children}</span>;
}
export const tonoEstado = (e: string): "azul" | "verde" | "rojo" | "gris" => {
  const s = e.toLowerCase();
  if (s.includes("confirmada") || s.includes("tomada") || s.includes("realizada")) return "verde";
  if (s.includes("omitida") || s.includes("cancelada")) return "rojo";
  if (s.includes("pendiente") || s.includes("programada")) return "azul";
  return "gris";
};

export function Titulo({ eyebrow, titulo, texto, accion }: { eyebrow?: string; titulo: string; texto?: string; accion?: React.ReactNode }) {
  return (
    <div className="titulo">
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

export function Fila({ href, titulo, sub, estado, children }: { href?: string; titulo: string; sub?: string; estado?: string; children?: React.ReactNode }) {
  const body = (
    <>
      <div className="fila-t"><strong>{titulo}</strong>{sub && <span>{sub}</span>}</div>
      {estado && <Badge tono={tonoEstado(estado)}>{estado}</Badge>}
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
