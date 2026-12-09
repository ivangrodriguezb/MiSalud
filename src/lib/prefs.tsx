"use client";
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type Prefs = { texto_grande: boolean; alto_contraste: boolean; reducir_movimiento: boolean };
const DEF: Prefs = { texto_grande: false, alto_contraste: false, reducir_movimiento: false };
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
    };
    if (next.texto_grande !== prefsSnapshot.texto_grande
      || next.alto_contraste !== prefsSnapshot.alto_contraste
      || next.reducir_movimiento !== prefsSnapshot.reducir_movimiento) {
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
  };
  useEffect(() => { aplicar(prefs); }, [prefs]);
  const setPrefs = useCallback((p: Prefs) => {
    prefsSnapshot = p;
    try { localStorage.setItem("mi-salud-prefs", JSON.stringify(p)); } catch {}
    window.dispatchEvent(new Event("mi-salud-prefs"));
  }, []);
  return <Ctx.Provider value={{ prefs, setPrefs }}>{children}</Ctx.Provider>;
}
export const usePrefs = () => useContext(Ctx);
