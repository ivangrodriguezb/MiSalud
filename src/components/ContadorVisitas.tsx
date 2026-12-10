"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Avisa al servidor cada vez que se abre una página (estadística anónima para el administrador). */
export function ContadorVisitas() {
  const ruta = usePathname();
  useEffect(() => {
    if (!ruta || ruta.startsWith("/admin")) return;
    const ref = document.referrer;
    fetch("/api/visita", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ruta, ref }), keepalive: true }).catch(() => {});
  }, [ruta]);
  return null;
}
