"use client";
import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Btn, Campo, Aviso } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { SinConfig } from "@/components/Shell";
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
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [msg, setMsg] = useState<{ t: string; tono: "rojo" | "verde" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedHealth, setAcceptedHealth] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("modo") === "crear") {
      startTransition(() => setModo("crear"));
    }
  }, []);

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
        router.replace("/app");
        router.refresh();
      } else {
        setMsg({ t: "Cuenta creada. Revisa tu correo y pulsa “Confirmar mi cuenta” para activarla.", tono: "verde" });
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
        <span className="marca-ico"><Icon name="salud" size={28} /></span>
        <div>
          <p className="eyebrow">Acceso seguro</p>
          <h1 style={{ fontSize: 30 }}>Te damos la bienvenida</h1>
          <p className="sub">Cuida tu salud y la de tu familia desde un solo lugar.</p>
        </div>
        {modo === "crear" && <Campo label="Nombre"><input value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" /></Campo>}
        <Campo label="Correo electrónico"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Campo>
        <Campo label="Contraseña"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} required minLength={modo === "crear" ? PASSWORD_MIN_LENGTH : 1} autoComplete={modo === "entrar" ? "current-password" : "new-password"} /></Campo>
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
        {modo === "entrar" && <Link className="login-link" href="/recuperar">¿Olvidaste tu contraseña?</Link>}
        <Btn variant="neutro" full onClick={() => { setModo(modo === "entrar" ? "crear" : "entrar"); setMsg(null); }}>
          {modo === "entrar" ? "Crear una cuenta" : "Ya tengo cuenta"}
        </Btn>
        <div className="aviso aviso-azul"><strong>Tus datos están protegidos</strong><span>Cada usuario solo puede ver su propia información.</span></div>
      </form>
    </div>
  );
}
