"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import { getSupabase, supabaseConfigurado } from "@/lib/supabase";
import { esAdmin } from "@/lib/admin";
import { usePerfilActivo } from "@/lib/active-profile";
import { usePrefs } from "@/lib/prefs";

const HERRAMIENTAS: { href: string; label: string; icon: IconName }[] = [
  { href: "/calendario", label: "Calendario", icon: "cita" },
  { href: "/notificaciones", label: "Notificaciones", icon: "aviso" },
  { href: "/historial", label: "Historial médico", icon: "documento" },
  { href: "/resumen", label: "Resumen para el médico", icon: "grafica" },
  { href: "/emergencia", label: "Ficha de emergencia", icon: "emergencia" },
];

const TABS: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/app", label: "Inicio", icon: "inicio", match: (p) => p === "/app" || p.startsWith("/notificaciones") || p.startsWith("/calendario") },
  { href: "/citas", label: "Citas", icon: "cita", match: (p) => p.startsWith("/citas") },
  { href: "/medicamentos", label: "Medicamentos", icon: "dosis", match: (p) => p.startsWith("/medicamentos") },
  { href: "/mi-salud", label: "Mi salud", icon: "medicion", match: (p) => p.startsWith("/mi-salud") || p.startsWith("/historial") },
  { href: "/perfil", label: "Perfil", icon: "perfil", match: (p) => p.startsWith("/perfil") || p.startsWith("/integraciones") },
];

export function Shell({ children, titulo, back, acciones, bare }: { children: React.ReactNode; titulo?: string; back?: string; acciones?: React.ReactNode; bare?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const { perfiles, perfilActivoId, perfilActivo, seleccionarPerfil } = usePerfilActivo();
  const { prefs, setPrefs } = usePrefs();
  const [themeEffect, setThemeEffect] = useState<{ mode: "day" | "night"; x: string; y: string } | null>(null);
  const themeTimer = useRef<number | null>(null);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!supabaseConfigurado()) return;
    getSupabase().auth.getSession().then(({ data }) => setAdmin(esAdmin(data.session?.user))).catch(() => {});
  }, []);
  const alternarTema = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const mode = prefs.tema_oscuro ? "day" : "night";
    setThemeEffect({ mode, x: `${rect.left + rect.width / 2}px`, y: `${rect.top + rect.height / 2}px` });
    setPrefs({ ...prefs, tema_oscuro: mode === "night" });
    if (themeTimer.current !== null) window.clearTimeout(themeTimer.current);
    themeTimer.current = window.setTimeout(() => setThemeEffect(null), 1100);
  };
  if (bare) return <div className="bare">{children}</div>;
  return (
    <div className="app">
      <aside className="side">
        <Link href="/app" className="marca"><span className="marca-ico"><Icon name="salud" /></span><span className="marca-txt"><b>Mi Salud</b><small>Espacio personal</small></span></Link>
        <p className="side-grupo">Principal</p>
        <nav aria-label="Principal">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={`side-link${t.match(path) ? " act" : ""}`}>
              <Icon name={t.icon} size={20} />{t.label}
            </Link>
          ))}
        </nav>
        <p className="side-grupo">Herramientas</p>
        <nav aria-label="Herramientas">
          {HERRAMIENTAS.map((t) => (
            <Link key={t.href} href={t.href} className={`side-link side-sec${path.startsWith(t.href) ? " act-sec" : ""}`}>
              <Icon name={t.icon} size={20} />{t.label}
            </Link>
          ))}
          {admin && (
            <Link href="/admin" className={`side-link side-sec side-admin${path.startsWith("/admin") ? " act-sec" : ""}`}>
              <Icon name="grafica" size={20} />Administración
            </Link>
          )}
        </nav>
        <Link href="/perfil" className="side-usuario"><Icon name="perfil" size={20} /><span><b>{perfilActivo?.nombre ?? "Mi perfil"}</b><small>Perfil activo</small></span></Link>
      </aside>
      <div className="main">
        <header className={`top${back ? " top-back" : " top-home"}`}>
          {back ? (
            <>
              <button className="icon-btn" aria-label="Volver" onClick={() => (back === "-1" ? router.back() : router.push(back))}><Icon name="atras" size={20} /></button>
              <h2>{titulo}</h2>
              {perfiles.length > 0 && <label className="selector-perfil">Viendo a:
                <select aria-label="Seleccionar perfil activo" value={perfilActivoId ?? ""} onChange={(event) => seleccionarPerfil(event.target.value)}>
                  {perfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.nombre}</option>)}
                </select>
              </label>}
              <button className="theme-toggle" type="button" onClick={alternarTema} aria-label={prefs.tema_oscuro ? "Activar modo día" : "Activar modo noche"} title={prefs.tema_oscuro ? "Modo día" : "Modo noche"}>
                <span key={prefs.tema_oscuro ? "sun" : "moon"} className={`theme-symbol ${prefs.tema_oscuro ? "is-sun" : "is-moon"}`} aria-hidden="true">
                  {prefs.tema_oscuro ? <Icon name="sol" size={20} /> : <Icon name="luna" size={20} />}
                </span>
              </button>
            </>
          ) : (
            <>
              <span className="marca-ico solo-movil"><Icon name="salud" /></span>
              <h2>{titulo ?? <><span className="solo-movil">Mi Salud</span><span className="solo-escritorio">Resumen personal</span></>}</h2>
              {perfiles.length > 0 && <label className="selector-perfil">Viendo a:
                <select aria-label="Seleccionar perfil activo" value={perfilActivoId ?? ""} onChange={(event) => seleccionarPerfil(event.target.value)}>
                  {perfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.nombre}</option>)}
                </select>
              </label>}
              <button className="theme-toggle" type="button" onClick={alternarTema} aria-label={prefs.tema_oscuro ? "Activar modo día" : "Activar modo noche"} title={prefs.tema_oscuro ? "Modo día" : "Modo noche"}>
                <span key={prefs.tema_oscuro ? "sun" : "moon"} className={`theme-symbol ${prefs.tema_oscuro ? "is-sun" : "is-moon"}`} aria-hidden="true">
                  {prefs.tema_oscuro ? <Icon name="sol" size={20} /> : <Icon name="luna" size={20} />}
                </span>
              </button>
              <Link href="/notificaciones" className="chip-aviso" aria-label="Avisos"><Icon name="aviso" size={17} /><span className="chip-aviso-text">Avisos</span></Link>
            </>
          )}
        </header>
        <main className="scroll"><div className="contenido">{children}</div></main>
        {acciones && <div className="acciones"><div className="acciones-in">{acciones}</div></div>}
        <nav className="tabs" aria-label="Principal">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={`tab${t.match(path) ? " act" : ""}`} aria-current={t.match(path) ? "page" : undefined}>
              <Icon name={t.icon} /><span>{t.label}</span>
            </Link>
          ))}
        </nav>
      </div>
      {themeEffect && (
        <div
          key={`${themeEffect.mode}-${themeEffect.x}-${themeEffect.y}`}
          className={`theme-reveal ${themeEffect.mode}`}
          style={{ "--theme-origin-x": themeEffect.x, "--theme-origin-y": themeEffect.y } as React.CSSProperties}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function SinConfig() {
  if (supabaseConfigurado()) return null;
  return (
    <div className="aviso aviso-rojo" style={{ margin: 16 }}>
      <strong>Falta configurar Supabase</strong>
      <span>Define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (ver README).</span>
    </div>
  );
}
