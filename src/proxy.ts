import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SUPABASE_ORIGEN = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "https://*.supabase.co";

/** Política de contenido con un código único (nonce) por visita: solo corren los scripts de la propia app. */
function politicaContenido(nonce: string) {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${SUPABASE_ORIGEN}`,
    "font-src 'self' data:",
    `connect-src 'self' ${SUPABASE_ORIGEN} https://*.supabase.co wss://*.supabase.co`,
    "media-src 'self' blob:",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com " + SUPABASE_ORIGEN,
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = politicaContenido(nonce);
  const respuesta = await revisar(request, nonce, csp);
  respuesta.headers.set("Content-Security-Policy", csp);
  return respuesta;
}

function seguir(request: NextRequest, nonce: string, csp: string) {
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  return NextResponse.next({ request: { headers } });
}

async function revisar(request: NextRequest, nonce: string, csp: string) {
  const pathname = request.nextUrl.pathname;
  const isLogin = pathname.startsWith("/login");
  const isPublic = pathname === "/"
    || isLogin
    || ["/privacidad", "/terminos", "/datos", "/ayuda", "/recuperar", "/restablecer", "/manifest.webmanifest", "/sw.js", "/api/auditoria/login", "/api/auth/login", "/api/auth/registro", "/api/auth/recuperar", "/api/auth/restablecer", "/api/cron/recordatorios", "/api/notificaciones/cancelar", "/compartir", "/api/ics", "/auth/google", "/auth/callback", "/api/visita"].includes(pathname)
    || pathname.startsWith("/icons/");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (isPublic) return seguir(request, nonce, csp);
    const redirect = NextResponse.redirect(new URL("/login", request.url));
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }

  let response = seguir(request, nonce, csp);
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = seguir(request, nonce, csp);
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();

  if (!user && !isPublic) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/login";
    const response = NextResponse.redirect(redirect);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  if (user && pathname === "/") {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/app";
    redirect.search = "";
    return NextResponse.redirect(redirect);
  }
  if (user && isLogin) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/app";
    return NextResponse.redirect(redirect);
  }
  if (!isPublic) response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
