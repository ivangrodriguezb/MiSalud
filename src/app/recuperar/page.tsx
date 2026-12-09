"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { Aviso, Btn, Campo } from "@/components/ui";

const emailSchema = z.string().email();

export default function RecuperarContrasena() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!emailSchema.safeParse(email).success) {
      setError("Escribe un correo electrónico válido.");
      return;
    }

    setBusy(true);
    try {
      await fetch("/api/auth/recuperar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="centro">
      <form className="login" onSubmit={enviar}>
        <p className="eyebrow">Recuperar acceso</p>
        <h1>Restablecer contraseña</h1>
        <p className="sub">Escribe tu correo y te enviaremos instrucciones si podemos completar la solicitud.</p>
        {sent ? (
          <Aviso tono="verde" titulo="Solicitud recibida" texto="Si existe una cuenta asociada, recibirás un correo con los siguientes pasos." />
        ) : (
          <>
            <Campo label="Correo electrónico"><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Campo>
            {error && <Aviso tono="rojo" titulo={error} />}
            <Btn type="submit" full disabled={busy}>Enviar instrucciones</Btn>
          </>
        )}
        <Link className="login-link" href="/login">Volver a iniciar sesión</Link>
      </form>
    </div>
  );
}
