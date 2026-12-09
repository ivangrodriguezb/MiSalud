"use client";
import { Icon } from "@/components/Icon";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Aviso, Titulo } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";

const OPC = ["En el momento", "5 minutos antes", "15 minutos antes", "30 minutos antes", "1 hora antes"];
export default function Preferencias() {
  const [sel, setSel] = useState("30 minutos antes"); const [ok, setOk] = useState(false);
  useEffect(() => { getSupabase().from("preferencias").select("anticipacion").maybeSingle().then(({ data }) => data && setSel(data.anticipacion)); }, []);
  async function elegir(o: string) {
    setSel(o); const sb = getSupabase(); const { data: { user } } = await sb.auth.getUser();
    await sb.from("preferencias").upsert({ user_id: user!.id, anticipacion: o }); setOk(true);
  }
  return (
    <Shell titulo="Preferencias" back="/perfil">
      <Titulo eyebrow="Recordatorios" titulo="Antelación de avisos" texto="Elige cuándo quieres recibir tus recordatorios." />
      <div className="modal-acc">{OPC.map((o) => <button key={o} className={`opcion${sel === o ? " sel" : ""}`} onClick={() => elegir(o)}>{o}{sel === o && <Icon name="confirmar" size={18} />}</button>)}</div>
      {ok && <Aviso titulo="Preferencia guardada" />}
    </Shell>
  );
}
