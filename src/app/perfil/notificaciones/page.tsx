"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { Shell } from "@/components/Shell";
import { Aviso, Btn, Campo, Cargando, Titulo } from "@/components/ui";

const preferencesSchema = z.object({
  push_habilitado: z.boolean(),
  correo_habilitado: z.boolean(),
  mostrar_detalles_notificacion: z.boolean(),
  anticipacion_minutos: z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30), z.literal(60)]),
  silencio_desde: z.string(),
  silencio_hasta: z.string(),
});
type Preferences = z.infer<typeof preferencesSchema>;
const defaultPreferences: Preferences = {
  push_habilitado: false,
  correo_habilitado: false,
  mostrar_detalles_notificacion: false,
  anticipacion_minutos: 15,
  silencio_desde: "22:00",
  silencio_hasta: "07:00",
};

function applicationKey(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

async function responseError(response: Response, fallback: string) {
  const payload = await response.json().catch(() => null) as { error?: string } | null;
  return payload?.error ?? fallback;
}

export default function NotificacionesPerfil() {
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [silencio, setSilencio] = useState({ desde: "22:00", hasta: "07:00" });
  const [esIos, setEsIos] = useState(false);
  const [instalada, setInstalada] = useState(false);
  const [permiso, setPermiso] = useState<string>("default");
  useEffect(() => {
    void Promise.resolve().then(() => {
      const ua = navigator.userAgent;
      setEsIos(/iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document));
      setInstalada(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
      if ("Notification" in window) setPermiso(Notification.permission);
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/notificaciones/preferencias", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response, "No se pudieron cargar las preferencias."));
        const parsed = preferencesSchema.safeParse(await response.json());
        if (!parsed.success) throw new Error("Las preferencias recibidas no son válidas.");
        if (active) {
          setPreferences({ ...parsed.data, silencio_desde: parsed.data.silencio_desde.slice(0, 5), silencio_hasta: parsed.data.silencio_hasta.slice(0, 5) });
          setSilencio({ desde: parsed.data.silencio_desde.slice(0, 5), hasta: parsed.data.silencio_hasta.slice(0, 5) });
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "No se pudieron cargar las preferencias.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function guardar(next: Preferences) {
    const response = await fetch("/api/notificaciones/preferencias", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!response.ok) throw new Error(await responseError(response, "No se pudieron guardar las preferencias."));
    setPreferences(next);
  }

  async function activarPush() {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const ua = navigator.userAgent;
      const ios = /iPad|iPhone|iPod/.test(ua);
      const standalone = window.matchMedia("(display-mode: standalone)").matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (ios && !standalone) throw new Error("En iPhone o iPad, primero añade Mi Salud a la pantalla de inicio y ábrela desde ese icono.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Este navegador no admite notificaciones push.");
      }
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) throw new Error("Los avisos todavía no están configurados en el sitio. Inténtalo más tarde.");
      const permission = await Notification.requestPermission();
      setPermiso(permission);
      if (permission !== "granted") throw new Error(permission === "denied"
        ? "Las notificaciones están bloqueadas para Mi Salud. Actívalas en los ajustes del navegador (ícono del candado junto a la dirección → Notificaciones → Permitir) y vuelve a intentarlo."
        : "Debes tocar «Permitir» cuando el navegador pregunte por las notificaciones.");
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationKey(publicKey),
      });
      const serialized = subscription.toJSON();
      if (!serialized.endpoint || !serialized.keys?.p256dh || !serialized.keys.auth) {
        throw new Error("El navegador no entregó una suscripción válida.");
      }
      const saveSubscription = await fetch("/api/notificaciones/suscripcion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: serialized.endpoint, keys: serialized.keys }),
      });
      if (!saveSubscription.ok) throw new Error(await responseError(saveSubscription, "No se pudo registrar este dispositivo."));
      const next = { ...preferences, push_habilitado: true };
      await guardar(next);
      setSuccess("Los avisos push están activados en este dispositivo.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron activar los avisos push.");
    } finally {
      setBusy(false);
    }
  }

  async function desactivarPush() {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/notificaciones/suscripcion", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!response.ok) throw new Error(await responseError(response, "No se pudo desactivar este dispositivo."));
        await subscription.unsubscribe();
      }
      await guardar({ ...preferences, push_habilitado: false });
      setSuccess("Los avisos push se desactivaron.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron desactivar los avisos push.");
    } finally {
      setBusy(false);
    }
  }

  async function probarPush() {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/notificaciones/prueba", { method: "POST" });
      if (!response.ok) throw new Error(await responseError(response, "No se pudo enviar la prueba."));
      setSuccess("Enviamos un aviso de prueba a este dispositivo.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo enviar la prueba.");
    } finally {
      setBusy(false);
    }
  }

  async function guardarOpciones(next: Preferences) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await guardar(next);
      setSuccess("Guardamos tus preferencias.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron guardar las preferencias.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Shell titulo="Notificaciones" back="/perfil"><Cargando /></Shell>;
  return (
    <Shell titulo="Notificaciones" back="/perfil">
      <Titulo eyebrow="Recordatorios" titulo="Preferencias de notificaciones" texto="Elige cómo y cuándo quieres recibir tus recordatorios de medicamentos y citas." />
      {error && <Aviso tono="rojo" titulo={error} />}
      {success && <Aviso titulo={success} />}

      <section className="tarjeta">
        <h2>Notificaciones en este dispositivo</h2>
        <p className="sub">El texto es genérico por defecto y no muestra medicamentos, dosis, diagnósticos ni nombres de profesionales.</p>
        {esIos && !instalada && <Aviso tono="azul" titulo="En iPhone o iPad hay un paso antes" texto="Abre Mi Salud en Safari, toca Compartir → Agregar a pantalla de inicio, y luego abre la app desde ese ícono. Ahí sí podrás activar los avisos." />}
        {permiso === "denied" && <Aviso tono="rojo" titulo="Las notificaciones están bloqueadas" texto="Actívalas en los ajustes del navegador o del celular para Mi Salud y vuelve a esta pantalla." />}
        {preferences.push_habilitado && <Aviso titulo="Avisos activados" texto="Recibirás tus recordatorios en este dispositivo." />}
        <div className="grupo grid2">
          {!preferences.push_habilitado
            ? <Btn onClick={activarPush} disabled={busy}>Activar avisos push</Btn>
            : <Btn variant="neutro" onClick={desactivarPush} disabled={busy}>Desactivar avisos push</Btn>}
          {preferences.push_habilitado && <Btn variant="secundario" onClick={probarPush} disabled={busy}>Enviar prueba</Btn>}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Detalles en los avisos</h2>
        <p className="sub">Si activas esta opción, alguien que vea tu pantalla o tu correo podría conocer datos de salud.</p>
        <label className="consent-check">
          <input type="checkbox" checked={preferences.mostrar_detalles_notificacion} onChange={(event) => void guardarOpciones({ ...preferences, mostrar_detalles_notificacion: event.target.checked })} disabled={busy} />
          <span>Mostrar detalles de medicamentos y citas. Desactivado por defecto.</span>
        </label>
      </section>

      <section className="tarjeta">
        <h2>Horario de recordatorio</h2>
        <Campo label="Antelación">
          <select value={preferences.anticipacion_minutos} onChange={(event) => void guardarOpciones({ ...preferences, anticipacion_minutos: Number(event.target.value) as Preferences["anticipacion_minutos"] })} disabled={busy}>
            <option value={0}>En el momento</option><option value={5}>5 minutos antes</option><option value={15}>15 minutos antes</option><option value={30}>30 minutos antes</option><option value={60}>1 hora antes</option>
          </select>
        </Campo>
        <div className="grupo grid2">
          <Campo label="No molestar desde"><input type="time" value={silencio.desde} onChange={(event) => setSilencio({ ...silencio, desde: event.target.value })} /></Campo>
          <Campo label="No molestar hasta"><input type="time" value={silencio.hasta} onChange={(event) => setSilencio({ ...silencio, hasta: event.target.value })} /></Campo>
        </div>
        <p className="sub">En ese horario no te llegarán avisos.</p>
        {(silencio.desde !== preferences.silencio_desde || silencio.hasta !== preferences.silencio_hasta) && (
          <Btn full icon="confirmar" disabled={busy || !/^\d{2}:\d{2}$/.test(silencio.desde) || !/^\d{2}:\d{2}$/.test(silencio.hasta)}
            onClick={() => void guardarOpciones({ ...preferences, silencio_desde: silencio.desde, silencio_hasta: silencio.hasta })}>Guardar horario</Btn>
        )}
      </section>
    </Shell>
  );
}
