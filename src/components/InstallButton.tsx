"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [instructions, setInstructions] = useState<"ios" | "other" | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
      return;
    }

    if (!prompt) {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)
        || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      setInstructions(isIOS ? "ios" : "other");
      return;
    }

    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setPrompt(null);
  }

  return (
    <div className="install-control">
      <button className="btn btn-secundario" type="button" onClick={install} aria-expanded={Boolean(instructions)}>
        {installed ? "Mi Salud está instalada" : "Instalar Mi Salud"}
      </button>
      {instructions && !installed && (
        <p className="install-instructions" role="status">
          {instructions === "ios"
            ? "En Safari, toca Compartir y elige «Añadir a pantalla de inicio»."
            : "Abre el menú de tu navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio»."}
        </p>
      )}
    </div>
  );
}
