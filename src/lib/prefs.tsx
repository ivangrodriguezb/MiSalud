"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Prefs = { texto_grande: boolean; alto_contraste: boolean; reducir_movimiento: boolean };
const DEF: Prefs = { texto_grande: false, alto_contraste: false, reducir_movimiento: false };
const Ctx = createContext<{ prefs: Prefs; setPrefs: (p: Prefs) => void }>({ prefs: DEF, setPrefs: () => {} });

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setState] = useState<Prefs>(DEF);
  const aplicar = (p: Prefs) => {
    const h = document.documentElement;
    h.dataset.texto = p.texto_grande ? "grande" : "normal";
    h.dataset.contraste = p.alto_contraste ? "alto" : "normal";
    h.dataset.movimiento = p.reducir_movimiento ? "reducido" : "normal";
  };
  useEffect(() => {
    try {
      const raw = localStorage.getItem("mi-salud-prefs");
      if (raw) { const p = { ...DEF, ...JSON.parse(raw) }; setState(p); aplicar(p); }
    } catch {}
  }, []);
  const setPrefs = useCallback((p: Prefs) => {
    setState(p); aplicar(p);
    try { localStorage.setItem("mi-salud-prefs", JSON.stringify(p)); } catch {}
  }, []);
  return <Ctx.Provider value={{ prefs, setPrefs }}>{children}</Ctx.Provider>;
}
export const usePrefs = () => useContext(Ctx);
