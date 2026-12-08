import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseDeSesion } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function POST() {
  const { data: { user } } = await supabaseDeSesion().auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Servicio no configurado" }, { status: 500 });

  const admin = supabaseAdmin();
  // 1) Archivos del usuario en Storage (carpeta = id del usuario)
  const { data: files } = await admin.storage.from("documentos").list(user.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("documentos").remove(files.map((f) => `${user.id}/${f.name}`));
  // 2) Usuario de Auth: las tablas se borran en cascada (ON DELETE CASCADE)
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "No se pudo eliminar la cuenta" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
