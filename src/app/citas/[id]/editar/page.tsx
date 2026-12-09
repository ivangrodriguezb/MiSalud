"use client";
import { useParams } from "next/navigation";
import { CitaForm } from "@/components/CitaForm";
import { Shell } from "@/components/Shell";
import { Cargando } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import type { Cita } from "@/lib/agenda";
import { usePerfilActivo } from "@/lib/active-profile";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const { perfilActivoId } = usePerfilActivo();
  const { data } = useLoad(async (sb) => {
    if (!perfilActivoId) return null;
    return (await sb.from("citas").select("*").eq("id", id).eq("perfil_id", perfilActivoId).maybeSingle()).data as Cita | null;
  }, `${id}:${perfilActivoId ?? ""}`);
  if (!data) return <Shell titulo="Editar cita" back="/citas"><Cargando /></Shell>;
  return <CitaForm inicial={data} />;
}
