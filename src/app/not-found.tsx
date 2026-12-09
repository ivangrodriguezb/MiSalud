"use client";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found-card">
        <span className="marca-ico"><Icon name="salud" size={30} /></span>
        <p className="eyebrow">Error 404</p>
        <h1>Esta página no está en tu camino</h1>
        <p>Puede haberse movido o la dirección no existe. Vuelve a Mi Salud y sigue cuidando tu información.</p>
        <Link className="btn btn-principal" href="/app">Volver al inicio</Link>
        <Link className="btn btn-neutro" href="/">Ir a la página principal</Link>
      </div>
    </main>
  );
}
