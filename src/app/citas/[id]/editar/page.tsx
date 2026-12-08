"use client";
import { useParams } from "next/navigation";
import { CitaForm } from "@/components/CitaForm";
import { Shell } from "@/components/Shell";
import { Cargando } from "@/components/ui";
import { useLoad } from "@/lib/hooks";
import type { Cita } from "@/lib/agenda";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const { data } = useLoad(async (sb) => (await sb.from("citas").select("*").eq("id", id).single()).data as Cita, [id]);
  if (!data) return <Shell titulo="Editar cita" back="/citas"><Cargando /></Shell>;
  return <CitaForm inicial={data} />;
}
