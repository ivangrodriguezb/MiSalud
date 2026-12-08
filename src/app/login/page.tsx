"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { Btn, Campo, Aviso } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { SinConfig } from "@/components/Shell";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [msg, setMsg] = useState<{ t: string; tono: "rojo" | "verde" } | null>(null);
  const [busy, setBusy] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = getSupabase();
    if (modo === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) setMsg({ t: "Correo o contraseña incorrectos.", tono: "rojo" });
      else { router.replace("/"); router.refresh(); }
    } else {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { nombre } } });
      if (error) setMsg({ t: error.message, tono: "rojo" });
      else if (data.session) { router.replace("/"); router.refresh(); }
      else setMsg({ t: "Te enviamos un correo para confirmar tu cuenta.", tono: "verde" });
    }
    setBusy(false);
  }

  return (
    <div className="centro">
      <form className="login" onSubmit={enviar}>
        <SinConfig />
        <span className="marca-ico"><Icon name="salud" size={28} /></span>
        <div>
          <p className="eyebrow">Acceso seguro</p>
          <h1 style={{ fontSize: 30 }}>Bienvenida a Mi Salud</h1>
          <p className="sub">Cuida tu salud y la de tu familia desde un solo lugar.</p>
        </div>
        {modo === "crear" && <Campo label="Nombre"><input value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" /></Campo>}
        <Campo label="Correo electrónico"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Campo>
        <Campo label="Contraseña"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} required minLength={6} autoComplete={modo === "entrar" ? "current-password" : "new-password"} /></Campo>
        {msg && <Aviso tono={msg.tono} titulo={msg.t} />}
        <Btn type="submit" full disabled={busy}>{modo === "entrar" ? "Iniciar sesión" : "Crear cuenta"}</Btn>
        <Btn variant="neutro" full onClick={() => { setModo(modo === "entrar" ? "crear" : "entrar"); setMsg(null); }}>
          {modo === "entrar" ? "Crear una cuenta" : "Ya tengo cuenta"}
        </Btn>
        <div className="aviso aviso-azul"><strong>Tus datos están protegidos</strong><span>Cada usuario solo puede ver su propia información.</span></div>
      </form>
    </div>
  );
}
