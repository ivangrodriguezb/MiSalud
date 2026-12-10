import { NextResponse, type NextRequest } from "next/server";
import { supabaseDeSesion } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

// Inicia el acceso con Google. ?c=1 indica que la persona aceptó términos y datos de salud en el formulario.
export async function GET(request: NextRequest) {
  const origen = request.nextUrl.origin;
  const acepto = request.nextUrl.searchParams.get("c") === "1";
  const supabase = await supabaseDeSesion();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origen}/auth/callback${acepto ? "?c=1" : ""}`,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data?.url) return NextResponse.redirect(`${origen}/login?aviso=google-error`);
  const res = NextResponse.redirect(data.url);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
