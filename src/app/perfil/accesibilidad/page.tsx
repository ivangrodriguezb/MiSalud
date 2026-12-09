"use client";
import { Shell } from "@/components/Shell";
import { Titulo } from "@/components/ui";
import { usePrefs, type Prefs } from "@/lib/prefs";
import { getSupabase } from "@/lib/supabase";

const FILAS: { k: keyof Prefs; t: string; d: string }[] = [
  { k: "texto_grande", t: "Texto grande", d: "Aumenta el tamaño de la letra en toda la app." },
  { k: "alto_contraste", t: "Alto contraste", d: "Bordes y textos más marcados." },
  { k: "reducir_movimiento", t: "Reducir movimiento", d: "Desactiva animaciones y transiciones." },
  { k: "tema_oscuro", t: "Modo noche", d: "Usa una paleta oscura y suave." },
  { k: "sonido", t: "Sonido táctil", d: "Reproduce un tono breve al tocar controles." },
];
export default function Accesibilidad() {
  const { prefs, setPrefs } = usePrefs();
  async function cambiar(k: keyof Prefs, v: boolean) {
    const n = { ...prefs, [k]: v }; setPrefs(n);
    const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    if (user) await sb.from("preferencias").upsert({
      user_id: user.id,
      texto_grande: n.texto_grande,
      alto_contraste: n.alto_contraste,
      reducir_movimiento: n.reducir_movimiento,
    });
  }
  return (
    <Shell titulo="Accesibilidad" back="/perfil">
      <Titulo eyebrow="Ajustes" titulo="Accesibilidad" texto="Adapta la experiencia a tus necesidades." />
      {FILAS.map((f) => (
        <label key={f.k} className="interruptor"><span><strong>{f.t}</strong><br /><span className="sub">{f.d}</span></span>
          <input type="checkbox" checked={prefs[f.k]} onChange={(e) => cambiar(f.k, e.target.checked)} /></label>
      ))}
    </Shell>
  );
}
