"use client";

import Link from "next/link";
import { useState } from "react";
import { Aviso, Btn, Campo } from "@/components/ui";
import { PASSWORD_MIN_LENGTH, passwordProblem, passwordStrength } from "@/lib/password-policy";

export default function RestablecerContrasena() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function guardar(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/restablecer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const r = await response.json().catch(() => ({})) as { error?: string };
        setError(response.status === 400 && r.error ? r.error : "El enlace pudo vencer. Solicita uno nuevo e inténtalo otra vez.");
      }
      else setDone(true);
    } catch {
      setError("No pudimos actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="centro">
      <form className="login" onSubmit={guardar}>
        <p className="eyebrow">Seguridad de la cuenta</p>
        <h1>Elige una contraseña nueva</h1>
        {done ? (
          <>
            <Aviso tono="verde" titulo="Contraseña actualizada" texto="Ya puedes continuar con tu cuenta." />
            <Btn full href="/app">Abrir Mi Salud</Btn>
          </>
        ) : (
          <>
            <Campo label="Nueva contraseña"><input type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required value={password} onChange={(event) => setPassword(event.target.value)} /></Campo>
            <p className="sub">Mínimo {PASSWORD_MIN_LENGTH} caracteres. Fortaleza: {["baja", "básica", "buena", "fuerte", "muy fuerte"][passwordStrength(password)]}.</p>
            {error && <Aviso tono="rojo" titulo={error} />}
            <Btn type="submit" full disabled={busy}>Guardar contraseña</Btn>
          </>
        )}
        <Link className="login-link" href="/login">Volver a iniciar sesión</Link>
      </form>
    </div>
  );
}
