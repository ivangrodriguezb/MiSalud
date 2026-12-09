"use client";

import { useEffect } from "react";

export function PwaUpdater() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    let registration: ServiceWorkerRegistration | null = null;
    let reloading = false;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const reloadAfterUpdate = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    const checkForUpdate = () => {
      if (document.visibilityState === "visible" && registration) {
        void registration.update().catch((error: unknown) => {
          console.error("No se pudo comprobar si hay una actualización de Mi Salud.", error);
        });
      }
    };

    const register = async () => {
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await registration.update();
      } catch (error) {
        console.error("No se pudo registrar el actualizador de Mi Salud.", error);
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", reloadAfterUpdate);
    window.addEventListener("focus", checkForUpdate);
    document.addEventListener("visibilitychange", checkForUpdate);
    void register();

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", reloadAfterUpdate);
      window.removeEventListener("focus", checkForUpdate);
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
  }, []);

  return null;
}
