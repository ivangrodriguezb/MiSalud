"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

/** Muestra un recordatorio en el Inicio si este celular todavía no recibe avisos de Mi Salud. */
export function AvisoActivarPush() {
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
      if (Notification.permission === "denied") { if (vivo) setMostrar(true); return; }
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (vivo && !sub) setMostrar(true);
    })().catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!mostrar) return null;
  return (
    <Link href="/perfil/notificaciones" className="aviso-push">
      <span className="aviso-push-ico"><Icon name="aviso" size={22} /></span>
      <span><b>Activa los avisos en este celular</b><small>Sin esto no te llegan los recordatorios de citas ni de medicamentos.</small></span>
      <Icon name="derecha" size={20} />
    </Link>
  );
}
