"use client";
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type Prefs = { texto_grande: boolean; alto_contraste: boolean; reducir_movimiento: boolean; tema_oscuro: boolean; sonido: boolean };
const DEF: Prefs = { texto_grande: false, alto_contraste: false, reducir_movimiento: false, tema_oscuro: false, sonido: false };
const Ctx = createContext<{ prefs: Prefs; setPrefs: (p: Prefs) => void }>({ prefs: DEF, setPrefs: () => {} });
let prefsSnapshot = DEF;

function leerPrefs(): Prefs {
  try {
    const raw = localStorage.getItem("mi-salud-prefs");
    if (!raw) return prefsSnapshot;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return prefsSnapshot;
    const value = parsed as Partial<Prefs>;
    const next = {
      texto_grande: value.texto_grande === true,
      alto_contraste: value.alto_contraste === true,
      reducir_movimiento: value.reducir_movimiento === true,
      tema_oscuro: value.tema_oscuro === true,
      sonido: value.sonido === true,
    };
    if (next.texto_grande !== prefsSnapshot.texto_grande
      || next.alto_contraste !== prefsSnapshot.alto_contraste
      || next.reducir_movimiento !== prefsSnapshot.reducir_movimiento
      || next.tema_oscuro !== prefsSnapshot.tema_oscuro
      || next.sonido !== prefsSnapshot.sonido) {
      prefsSnapshot = next;
    }
    return prefsSnapshot;
  } catch {
    return prefsSnapshot;
  }
}

function suscribirPrefs(notificar: () => void) {
  const listener = () => notificar();
  window.addEventListener("storage", listener);
  window.addEventListener("mi-salud-prefs", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("mi-salud-prefs", listener);
  };
}

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const prefs = useSyncExternalStore(suscribirPrefs, leerPrefs, () => DEF);
  const aplicar = (p: Prefs) => {
    const h = document.documentElement;
    h.dataset.texto = p.texto_grande ? "grande" : "normal";
    h.dataset.contraste = p.alto_contraste ? "alto" : "normal";
    h.dataset.movimiento = p.reducir_movimiento ? "reducido" : "normal";
    h.dataset.tema = p.tema_oscuro ? "oscuro" : "claro";
  };
  useEffect(() => { aplicar(prefs); }, [prefs]);
  useEffect(() => {
    if (!prefs.sonido) return;
    let audio: AudioContext | null = null;
    const activar = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest("button,a,input,select")) return;
      const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      audio ??= new Context();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(540, audio.currentTime);
      gain.gain.setValueAtTime(0.025, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.09);
    };
    window.addEventListener("pointerdown", activar);
    return () => window.removeEventListener("pointerdown", activar);
  }, [prefs.sonido]);
  const setPrefs = useCallback((p: Prefs) => {
    prefsSnapshot = p;
    try { localStorage.setItem("mi-salud-prefs", JSON.stringify(p)); } catch {}
    window.dispatchEvent(new Event("mi-salud-prefs"));
  }, []);
  return <Ctx.Provider value={{ prefs, setPrefs }}>{children}</Ctx.Provider>;
}
export const usePrefs = () => useContext(Ctx);
