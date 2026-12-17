"use client";
import { startTransition, useEffect, useState } from "react";
import { Btn, Campo, Aviso } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { SinConfig } from "@/components/Shell";
import { MascotaCorazon } from "@/components/MascotaCorazon";
import { lanzarConfeti } from "@/lib/movimiento";
import Link from "next/link";
import { PASSWORD_MIN_LENGTH, passwordProblem, passwordStrength } from "@/lib/password-policy";
import { z } from "zod";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const signupSchema = credentialsSchema.extend({
  nombre: z.string().trim().min(1).max(120),
  password: z.string().min(PASSWORD_MIN_LENGTH),
  acceptedTerms: z.literal(true),
  acceptedHealth: z.literal(true),
});

export default function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [msg, setMsg] = useState<{ t: string; tono: "rojo" | "verde" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedHealth, setAcceptedHealth] = useState(false);

  const [google, setGoogle] = useState(false);
  const [foco, setFoco] = useState<"" | "email" | "pass" | "nombre">("");
  const [verPass, setVerPass] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const aviso = q.get("aviso");
    startTransition(() => {
      if (q.get("modo") === "crear") setModo("crear");
      if (aviso === "google-terminos") setMsg({ t: "Para crear tu cuenta con Google, primero marca las dos casillas de aceptación y vuelve a tocar «Continuar con Google».", tono: "rojo" });
      if (aviso === "google-error") setMsg({ t: "No pudimos entrar con Google. Inténtalo de nuevo o usa tu correo y contraseña.", tono: "rojo" });
    });
    // Mostrar el botón de Google solo si está activado en Supabase.
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => r.json()).then((s: { external?: { google?: boolean } }) => setGoogle(Boolean(s.external?.google))).catch(() => {});
  }, []);

  const googleListo = modo === "entrar" || (acceptedTerms && acceptedHealth);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const parsed = modo === "entrar"
      ? credentialsSchema.safeParse({ email, password: pass })
      : signupSchema.safeParse({ email, password: pass, nombre, acceptedTerms, acceptedHealth });
    if (!parsed.success) {
      const passwordMessage = modo === "crear" ? passwordProblem(pass) : null;
      setMsg({ t: passwordMessage ?? "Revisa los campos obligatorios e inténtalo de nuevo.", tono: "rojo" });
      setBusy(false);
      return;
    }
    try {
      const endpoint = modo === "entrar" ? "/api/auth/login" : "/api/auth/registro";
      const body = modo === "entrar"
        ? { email, password: pass }
        : { email, password: pass, nombre, consentimiento_terminos: acceptedTerms, consentimiento_salud: acceptedHealth };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json() as { ok?: boolean; session?: boolean; error?: string };
      if (!response.ok) {
        setMsg({
          t: modo === "entrar"
            ? "No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo."
            : result.error ?? "No pudimos crear la cuenta. Verifica los datos e inténtalo de nuevo.",
          tono: "rojo",
        });
      } else if (modo === "entrar" || result.session) {
        lanzarConfeti({ cantidad: 90 });
        // Carga completa para que la app lea la sesión nueva y traiga las familias.
        window.setTimeout(() => window.location.replace("/app"), 450);
      } else {
        setMsg({ t: "Cuenta creada. Ya puedes iniciar sesión con tu correo y contraseña.", tono: "verde" });
        lanzarConfeti();
      }
    } catch {
      setMsg({ t: "No pudimos completar la solicitud. Inténtalo de nuevo más tarde.", tono: "rojo" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="centro">
      <form className="login" onSubmit={enviar}>
        <SinConfig />
        <Link className="login-volver" href="/"><Icon name="atras" size={16} />Volver al inicio</Link>
        <MascotaCorazon
          atento={foco === "email" || foco === "nombre"}
          mirada={((foco === "nombre" ? nombre : email).length / 28) * 2 - 1}
          tapar={foco === "pass" && !verPass}
          espiar={foco === "pass" && verPass}
          animo={msg?.tono === "rojo" ? "triste" : msg?.tono === "verde" || busy ? "feliz" : "normal"}
        />
        <div>
          <p className="eyebrow">Acceso seguro</p>
          <h1 style={{ fontSize: 30 }}>Te damos la bienvenida</h1>
          <p className="sub">Cuida tu salud y la de tu familia desde un solo lugar.</p>
        </div>
        {modo === "crear" && <Campo label="Nombre"><input value={nombre} onChange={(e) => setNombre(e.target.value)} onFocus={() => setFoco("nombre")} onBlur={() => setFoco("")} required autoComplete="name" /></Campo>}
        <Campo label="Correo electrónico"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onFocus={() => setFoco("email")} onBlur={() => setFoco("")} required autoComplete="email" /></Campo>
        <Campo label="Contraseña">
          <span className="campo-pass">
            <input type={verPass ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} onFocus={() => setFoco("pass")} onBlur={() => setFoco("")} required minLength={modo === "crear" ? PASSWORD_MIN_LENGTH : 1} autoComplete={modo === "entrar" ? "current-password" : "new-password"} />
            <button type="button" className="ver-pass" onMouseDown={(e) => e.preventDefault()} onClick={() => setVerPass(!verPass)} aria-pressed={verPass}>{verPass ? "Ocultar" : "Mostrar"}</button>
          </span>
        </Campo>
        {modo === "crear" && (
          <>
            <div className="aviso aviso-azul" aria-live="polite">
              <strong>Seguridad de la contraseña</strong>
              <span>Mínimo {PASSWORD_MIN_LENGTH} caracteres. Fortaleza: {["baja", "básica", "buena", "fuerte", "muy fuerte"][passwordStrength(pass)]}.</span>
            </div>
            <label className="consent-check">
              <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} required />
              <span>Acepto los <Link href="/terminos" target="_blank" rel="noopener noreferrer">Términos</Link> y la <Link href="/privacidad" target="_blank" rel="noopener noreferrer">Política de Privacidad</Link>.</span>
            </label>
            <label className="consent-check">
              <input type="checkbox" checked={acceptedHealth} onChange={(event) => setAcceptedHealth(event.target.checked)} required />
              <span>Autorizo expresamente el tratamiento de mis datos sensibles de salud para las funciones de Mi Salud. <Link href="/datos" target="_blank" rel="noopener noreferrer">Más información</Link>.</span>
            </label>
          </>
        )}
        {msg && <Aviso tono={msg.tono} titulo={msg.t} />}
        <Btn type="submit" full disabled={busy}>{modo === "entrar" ? "Iniciar sesión" : "Crear cuenta"}</Btn>
        {google && (
          <>
            <div className="login-o"><span>o</span></div>
            <a
              className={`btn btn-google full${googleListo ? "" : " deshabilitado"}`}
              href={googleListo ? `/auth/google${modo === "crear" ? "?c=1" : ""}` : undefined}
              aria-disabled={!googleListo}
              onClick={(e) => { if (!googleListo) { e.preventDefault(); setMsg({ t: "Primero marca las dos casillas de aceptación.", tono: "rojo" }); } }}
            >
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Continuar con Google
            </a>
          </>
        )}
        {modo === "entrar" && <Link className="login-link" href="/recuperar">¿Olvidaste tu contraseña?</Link>}
        <Btn variant="neutro" full onClick={() => { setModo(modo === "entrar" ? "crear" : "entrar"); setMsg(null); }}>
          {modo === "entrar" ? "Crear una cuenta" : "Ya tengo cuenta"}
        </Btn>
        <div className="aviso aviso-azul"><strong>Tus datos están protegidos</strong><span>Cada usuario solo puede ver su propia información.</span></div>
      </form>
    </div>
  );
}
